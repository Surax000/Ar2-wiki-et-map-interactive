(() => {
  'use strict';
  const LANG_KEY='ar2-site-language', CACHE_KEY='ar2-site-i18n-v1';
  const ATTRS=['title','placeholder','aria-label','alt'];
  const SKIP=new Set(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA','INPUT','SELECT','OPTION','CODE','PRE','SVG','PATH']);
  const originals=new WeakMap(), applied=new WeakMap(), attrOriginals=new WeakMap(), attrApplied=new WeakMap();
  let lang='fr', generation=0, observer=null, queue=[], active=0, cache={};
  try { cache=JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')||{}; } catch (_) {}
  function saveCache(){try{const keys=Object.keys(cache);if(keys.length>500)keys.slice(0,keys.length-500).forEach(k=>delete cache[k]);localStorage.setItem(CACHE_KEY,JSON.stringify(cache));}catch(_){}}
  function original(node){if(!originals.has(node))originals.set(node,node.nodeValue||'');return originals.get(node);}
  function attrOriginal(el,a){let x=attrOriginals.get(el);if(!x){x={};attrOriginals.set(el,x);}if(!(a in x))x[a]=el.getAttribute(a)||'';return x[a];}
  function status(msg){let e=document.getElementById('site-language-status');if(!e){e=document.createElement('span');e.id='site-language-status';e.dataset.i18nSkip='true';e.className='text-[10px] text-tactical-muted self-center';document.getElementById('site-language-toggle')?.after(e);}if(e)e.textContent=msg;}
  function pump(){while(active<3&&queue.length){const job=queue.shift();active++;job().catch(()=>status('Some text could not be translated.')).finally(()=>{active--;pump();});}}
  function request(text,target,gen){
    const key=target+'|'+text;if(cache[key])return Promise.resolve(cache[key]);
    const url='https://translate.googleapis.com/translate_a/single?client=gtx&sl=fr&tl='+target+'&dt=t&q='+encodeURIComponent(text);
    return fetch(url,{mode:'cors',credentials:'omit',cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>{
      if(gen!==generation)return null;
      const out=Array.isArray(data?.[0])?data[0].map(x=>Array.isArray(x)?x[0]||'':'').join(''):'';
      if(!out)throw Error('Empty translation');cache[key]=out;saveCache();return out;
    });
  }
  function textNode(node,gen){
    if(!node.parentElement||!node.nodeValue?.trim()||SKIP.has(node.parentElement.tagName)||node.parentElement.closest('[data-i18n-skip="true"]')||node.parentElement.isContentEditable)return;
    const src=original(node);if(src.trim().length<2||/^https?:\/\//i.test(src.trim()))return;
    if(lang==='fr'){node.nodeValue=src;applied.set(node,'fr');return;}
    if(applied.get(node)==='en')return;
    queue.push(async()=>{if(gen!==generation||!node.isConnected)return;const out=await request(src,'en',gen);if(out&&gen===generation&&node.isConnected){node.nodeValue=out;applied.set(node,'en');}});
    pump();
  }
  function attribute(el,a,gen){
    if(el.closest('[data-i18n-skip="true"]'))return;
    const src=attrOriginal(el,a);if(!src.trim()||src.length>350)return;
    if(lang==='fr'){el.setAttribute(a,src);return;}
    let done=attrApplied.get(el);if(!done){done={};attrApplied.set(el,done);}if(done[a]==='en')return;
    queue.push(async()=>{if(gen!==generation||!el.isConnected)return;const out=await request(src,'en',gen);if(out&&gen===generation&&el.isConnected){el.setAttribute(a,out);done[a]='en';}});pump();
  }
  function walk(root,gen){
    if(!root)return;
    if(root.nodeType===Node.TEXT_NODE){textNode(root,gen);return;}
    if(root.nodeType!==Node.ELEMENT_NODE&&root.nodeType!==Node.DOCUMENT_NODE)return;
    if(root.nodeType===Node.ELEMENT_NODE){if(SKIP.has(root.tagName)||root.matches('[data-i18n-skip="true"]'))return;ATTRS.forEach(a=>{if(root.hasAttribute(a))attribute(root,a,gen);});}
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode())textNode(n,gen);
    root.querySelectorAll?.('*').forEach(el=>{if(SKIP.has(el.tagName)||el.matches('[data-i18n-skip="true"]'))return;ATTRS.forEach(a=>{if(el.hasAttribute(a))attribute(el,a,gen);});});
  }
  function setLanguage(next){
    if(!['fr','en'].includes(next))return;
    generation++;const gen=generation;lang=next;queue=[];
    try{localStorage.setItem(LANG_KEY,lang);}catch(_){}
    document.documentElement.lang=lang;
    const label=document.getElementById('site-language-label'),btn=document.getElementById('site-language-toggle');
    if(label)label.textContent=lang==='fr'?'🇫🇷 FR':'🇬🇧 EN';
    if(btn)btn.title=lang==='fr'?'Switch the entire site to English':'Passer tout le site en français';
    observer?.disconnect();
    if(lang==='fr'){
      const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(originals.has(n))n.nodeValue=originals.get(n);
      document.body.querySelectorAll('*').forEach(el=>{const values=attrOriginals.get(el);if(values)Object.keys(values).forEach(a=>el.setAttribute(a,values[a]));});
      status('Français activé.');
    }else{status('Translating the site…');walk(document.body,gen);}
    observer?.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  function init(){
    const btn=document.getElementById('site-language-toggle');if(!btn)return;
    btn.addEventListener('click',()=>setLanguage(lang==='fr'?'en':'fr'));
    try{lang=localStorage.getItem(LANG_KEY)==='en'?'en':'fr';}catch(_){}
    observer=new MutationObserver(records=>{if(lang!=='en')return;const gen=generation;records.forEach(r=>{if(r.type==='characterData'){if(applied.get(r.target)==='en')return;textNode(r.target,gen);}else r.addedNodes.forEach(n=>walk(n,gen));});});
    observer.observe(document.body,{childList:true,subtree:true,characterData:true});
    const label=document.getElementById('site-language-label');if(label)label.textContent=lang==='fr'?'🇫🇷 FR':'🇬🇧 EN';
    if(lang==='en')requestAnimationFrame(()=>walk(document.body,generation));
  }
  window.AR2SiteLanguage={get language(){return lang;},setLanguage};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();