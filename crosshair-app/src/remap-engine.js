'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const MOUSE_CODES = new Set([1,2,3,4,5]);
const KEY_CODES = new Set(Array.from({length:255},(_,i)=>i+1));
function normalizeMappings(value){
 if(!Array.isArray(value))return [];
 const seen=new Set();
 return value.slice(0,128).flatMap(item=>{
  if(!item||typeof item!=='object')return [];
  const s=item.source||{},t=item.target||{};
  const st=s.type==='mouse'?'mouse':s.type==='key'?'key':null;
  const tt=t.type==='mouse'?'mouse':t.type==='key'?'key':null;
  const sc=Number(s.code),tc=Number(t.code);
  const sv=st==='mouse'?MOUSE_CODES.has(sc):st==='key'&&KEY_CODES.has(sc);
  const tv=tt==='mouse'?MOUSE_CODES.has(tc):tt==='key'&&KEY_CODES.has(tc);
  if(!sv||!tv)return [];
  const k=st+':'+sc;
  if(seen.has(k)||(st===tt&&sc===tc))return [];
  seen.add(k);
  return [{id:String(item.id||k).slice(0,64),source:{type:st,code:sc},target:{type:tt,code:tc}}];
 });
}
class RemapEngine{
 constructor(options={}){
  this.platform=options.platform||process.platform;
  this.resourcesPath=options.resourcesPath||process.resourcesPath;
  this.baseDir=options.baseDir||__dirname;
  this.child=null;
  this.status={supported:this.platform==='win32',running:false,ready:false,error:null};
  this.onStatus=typeof options.onStatus==='function'?options.onStatus:()=>{};
 }
 _emit(p){this.status={...this.status,...p};this.onStatus({...this.status});}
 _binaryPath(){return this.resourcesPath?path.join(this.resourcesPath,'native','remap-engine.exe'):path.join(this.baseDir,'native','remap-engine.exe');}
 start(){
  if(this.platform!=='win32'){this._emit({supported:false,running:false,ready:false,error:'Disponible uniquement sous Windows.'});return false;}
  if(this.child)return true;
  const binary=this._binaryPath();
  if(!fs.existsSync(binary)){this._emit({running:false,ready:false,error:'Moteur Windows absent : '+binary});return false;}
  try{
   const child=spawn(binary,[],{windowsHide:true,stdio:['pipe','pipe','pipe']});this.child=child;
   child.stdout.setEncoding('utf8');child.stdout.on('data',d=>{if(String(d).includes('READY'))this._emit({running:true,ready:true,error:null});});
   child.stderr.setEncoding('utf8');child.stderr.on('data',d=>this._emit({error:String(d).trim().slice(0,240)}));
   child.on('error',e=>{this.child=null;this._emit({running:false,ready:false,error:e.message});});
   child.on('exit',code=>{if(this.child===child)this.child=null;this._emit({running:false,ready:false,error:code&&code!==0?'Le moteur s’est arrêté (code '+code+').':null});});
   return true;
  }catch(e){this._emit({running:false,ready:false,error:e.message});return false;}
 }
 apply(mappings,enabled=true){
  const clean=normalizeMappings(mappings);
  if(!this.child||!this.child.stdin.writable)return false;
  this.child.stdin.write('CLEAR\n');
  for(const item of clean){
   const st=item.source.type==='key'?'K':'M',tt=item.target.type==='key'?'K':'M';
   this.child.stdin.write('MAP '+st+' '+item.source.code+' '+tt+' '+item.target.code+'\n');
  }
  this.child.stdin.write('ENABLE '+(enabled?1:0)+'\n');return true;
 }
 stop(){if(!this.child)return;const child=this.child;this.child=null;try{child.stdin.write('QUIT\n');child.stdin.end();}catch{}this._emit({running:false,ready:false});}
}
module.exports={RemapEngine,normalizeMappings};
