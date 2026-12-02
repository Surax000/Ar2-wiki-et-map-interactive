/* Guide des armes : réutilise le catalogue principal et ses images vérifiées. */
(function () {
    'use strict';

    const RARITIES = [
        { name: 'Commun', color: '#4ade80', note: 'Armes civiles et faciles à croiser.' },
        { name: 'Peu commun', color: '#38bdf8', note: 'Armes de police et de surplus.' },
        { name: 'Rare', color: '#facc15', note: 'Armes militaires et soviétiques.' },
        { name: 'Très rare', color: '#c084fc', note: 'Forces spéciales et apparitions spéciales.' }
    ];
    const GRADE_INFO = {
        Civil: { label: 'Civil', color: '#5fe1c2', detail: 'Maisons, magasins, granges et cabanes de chasse. Bon point de départ pour s’équiper.' },
        Police: { label: 'Police', color: '#60a5fa', detail: 'Commissariats, voitures de police et barrages routiers.' },
        Surplus: { label: 'Surplus', color: '#93c5fd', detail: 'Magasins de surplus militaire, entrepôts et caisses de surplus.' },
        Militaire: { label: 'Militaire', color: '#4ade80', detail: 'Bases militaires, checkpoints, tentes militaires et crashs d’hélicoptère.' },
        Soviet: { label: 'Soviétique', color: '#f87171', detail: 'Zones et camps soviétiques, dont l’événement du camp Spetsnaz.' },
        SF: { label: 'Forces spéciales', color: '#c084fc', detail: 'Spawns de forces spéciales, crashs d’hélicoptère et largages.' },
        Spécial: { label: 'Spécial', color: '#f472b6', detail: 'Événements spéciaux et apparitions aléatoires uniquement.' }
    };
    const RARITY_ORDER = { Commun: 1, 'Peu commun': 2, Rare: 3, 'Très rare': 4 };
    const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
    const normalize = value => String(value == null ? '' : value)
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const weapons = () => ALL_ITEMS.filter(item => item.type === 'weapon');
    let query = '';
    let sort = 'common';
    let category = 'Tous';
    let rarity = 'Toutes';
    let openId = null;

    function grade(item) {
        return GRADE_INFO[item.wclass] || GRADE_INFO.Civil;
    }

    function getRarity(item) {
        const info = CLASS_INFO[item.wclass];
        return item.rarity || (info && info.rarity) || 'Commun';
    }

    function matches(item) {
        if (category !== 'Tous' && item.category !== category) return false;
        if (rarity !== 'Toutes' && getRarity(item) !== rarity) return false;
        const haystack = [
            item.name, item.englishName, item.category, item.wclass, getRarity(item),
            item.caliber, item.fireMode, item.attach, item.description, item.loot,
            item.tier, item.mags, item.size
        ].filter(Boolean).join(' ');
        return normalize(haystack).includes(normalize(query.trim()));
    }

    function ordered(items) {
        const list = items.slice();
        return list.sort((a, b) => {
            if (sort === 'name') return a.name.localeCompare(b.name);
            if (sort === 'rare') {
                return (RARITY_ORDER[getRarity(b)] || 0) - (RARITY_ORDER[getRarity(a)] || 0) || a.name.localeCompare(b.name);
            }
            if (sort === 'damage') return (+b.headDamage || 0) - (+a.headDamage || 0) || a.name.localeCompare(b.name);
            if (sort === 'rate') return (+b.rof || 0) - (+a.rof || 0) || a.name.localeCompare(b.name);
            if (sort === 'capacity') return (+b.capacity || 0) - (+a.capacity || 0) || a.name.localeCompare(b.name);
            return (RARITY_ORDER[getRarity(a)] || 0) - (RARITY_ORDER[getRarity(b)] || 0) || a.name.localeCompare(b.name);
        });
    }

    function rarityBadge(item) {
        const rarityName = getRarity(item);
        const badgeClass = RARITY_BADGE[rarityName] || RARITY_BADGE.Commun;
        return `<span class="inline-flex rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${badgeClass}">${esc(rarityName)}</span>`;
    }

    function weaponImage(item, size) {
        if (typeof itemHero === 'function' && typeof itemImgInfo === 'function' && itemImgInfo(item.id)) {
            return itemHero(item.id, item.name, `weapon-guide-hero ${size || ''}`);
        }
        return `<div class="item-hero weapon-guide-hero ${size || ''}" aria-hidden="true">${typeof getWeaponSVG === 'function' ? getWeaponSVG(item.iconType) : ''}</div>`;
    }

    function sourceBadges(item) {
        const source = /^https:\/\//i.test(item.source || '')
            ? item.source
            : 'https://roblox-apocalypse-rising.fandom.com/wiki/Weapons_(Apocalypse_Rising_2)';
        const sourceLabel = item.source ? 'Source associée' : 'Wiki communautaire';
        return `<div class="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
            <a class="rounded-md border border-sky-400/40 px-2 py-1 text-sky-300 underline" href="${esc(source)}" target="_blank" rel="noopener noreferrer">${sourceLabel}</a>
            ${item.estimated ? '<span class="rounded-md border border-tactical-gold/50 px-2 py-1 text-tactical-gold">Données estimées ou partielles</span>' : '<span class="rounded-md border border-tactical-border px-2 py-1 text-tactical-muted">Données du catalogue</span>'}
        </div>`;
    }

    function card(item) {
        const info = grade(item);
        const compared = typeof compareList !== 'undefined' && compareList.includes(item.id);
        return `<article class="bg-tactical-card border border-tactical-border rounded-2xl p-4 hover:border-tactical-accent/70 hover:shadow-lg hover:shadow-tactical-accent/5 transition-all">
            <button type="button" data-wg-open="${esc(item.id)}" aria-label="Voir la fiche de ${esc(item.name)}" class="group w-full text-left">
            ${weaponImage(item, '')}
            <div class="flex items-start justify-between gap-2">
                <div class="min-w-0"><h3 class="font-extrabold text-white group-hover:text-tactical-accent">${esc(item.name)}</h3><p class="mt-1 text-[11px] text-tactical-muted">${esc(item.category)} · ${esc(item.caliber || 'Calibre non précisé')}</p></div>
                ${rarityBadge(item)}
            </div>
            <div class="mt-3 flex flex-wrap gap-1.5 text-[10px]">
                <span class="rounded-md border border-tactical-border px-2 py-1 text-white/80">${esc(info.label)}</span>
                <span class="rounded-md border border-tactical-border px-2 py-1 text-white/80">Tier ${esc(item.tier || '—')}</span>
                <span class="rounded-md border border-tactical-border px-2 py-1 text-white/80">${esc(item.fireMode || 'Mode inconnu')}</span>
            </div>
            <p class="mt-3 line-clamp-2 text-xs leading-relaxed text-tactical-muted">${esc(item.description || '')}</p>
            <div class="mt-3 border-t border-tactical-border/60 pt-3 text-[11px] leading-relaxed"><span class="font-bold text-tactical-gold">Loot :</span> <span class="text-white/80">${esc(item.loot || info.detail)}</span></div>
            <span class="mt-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-tactical-accent">Ouvrir la fiche <span aria-hidden="true">→</span></span>
            </button>
            ${sourceBadges(item)}
            <button type="button" data-wg-compare="${esc(item.id)}" class="mt-3 w-full rounded-xl border px-3 py-2 text-[11px] font-bold uppercase tracking-wider transition ${compared ? 'border-tactical-accent bg-tactical-accent/10 text-tactical-accent' : 'border-tactical-border text-white hover:border-tactical-accent/60'}">${compared ? 'Retirer du comparateur' : 'Comparer cette arme'}</button>
        </article>`;
    }

    function raritySummary(list) {
        const count = list.length || 1;
        return `<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">${RARITIES.map(entry => {
            const amount = list.filter(item => getRarity(item) === entry.name).length;
            const percent = Math.round(amount / count * 100);
            return `<button type="button" data-wg-rarity="${esc(entry.name)}" class="rounded-xl border ${rarity === entry.name ? 'border-tactical-accent bg-tactical-accent/10' : 'border-tactical-border bg-tactical-card'} p-3 text-left hover:border-tactical-accent/60">
                <span class="flex items-center justify-between gap-2"><b class="text-sm text-white">${esc(entry.name)}</b><span class="font-mono text-xs" style="color:${entry.color}">${amount}</span></span>
                <span class="mt-1 block text-[11px] text-tactical-muted">${esc(entry.note)}</span>
                <span class="mt-2 block h-1.5 overflow-hidden rounded-full bg-tactical-bg"><span class="block h-full rounded-full" style="width:${percent}%;background:${entry.color}"></span></span>
            </button>`;
        }).join('')}</div>
        <p class="mt-2 text-[10px] text-tactical-muted">Répartition des armes du catalogue par grade de rareté, pas une probabilité de drop.</p>`;
    }

    function gradesBlock(list) {
        return `<div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">${Object.keys(GRADE_INFO).map(key => {
            const info = GRADE_INFO[key];
            const amount = list.filter(item => item.wclass === key).length;
            const loot = CLASS_INFO[key] ? CLASS_INFO[key].loot : '';
            return `<article class="rounded-xl border border-tactical-border bg-tactical-card p-4">
                <div class="flex items-center justify-between gap-2"><h4 class="font-extrabold text-white">${esc(info.label)}</h4><span class="rounded-md border px-2 py-1 text-[10px] font-mono" style="color:${info.color};border-color:${info.color}66">${amount} arme(s)</span></div>
                <p class="mt-2 text-xs leading-relaxed text-tactical-muted">${esc(info.detail)}</p>
                ${loot ? `<p class="mt-2 text-[11px] text-white/80"><b class="text-tactical-accent">À chercher :</b> ${esc(loot)}</p>` : ''}
            </article>`;
        }).join('')}</div>`;
    }

    function lootTips() {
        return `<div class="grid grid-cols-1 gap-3 md:grid-cols-3">
            <article class="rounded-xl border border-tactical-border bg-tactical-card p-4"><h4 class="font-bold text-white">Caisses et points d’armes</h4><p class="mt-1 text-xs leading-relaxed text-tactical-muted">Inspecte les caisses d’armes et caisses militaires dans les bases, checkpoints et zones de surplus. Les caisses soviétiques sont à privilégier pour les armes de grade soviétique.</p></article>
            <article class="rounded-xl border border-tactical-border bg-tactical-card p-4"><h4 class="font-bold text-white">Bâtiments et emplacements au sol</h4><p class="mt-1 text-xs leading-relaxed text-tactical-muted">Fouille les armureries, commissariats, magasins de surplus et bâtiments militaires. Vérifie les tables, étagères et points de spawn au sol ; une arme n’est pas forcément dans un contenant.</p></article>
            <article class="rounded-xl border border-tactical-border bg-tactical-card p-4"><h4 class="font-bold text-white">Infectés et événements</h4><p class="mt-1 text-xs leading-relaxed text-tactical-muted">Les armes spéciales peuvent venir d’infectés uniques, d’événements, de crashs ou de largages. Consulte la fiche de l’arme : son lieu de loot précis prime sur ces conseils généraux.</p></article>
        </div>
        <p class="mt-3 text-[10px] text-tactical-muted">Les contenants et apparitions dépendent du lieu et de la rotation du jeu. Aucun contenant ne garantit une arme donnée ; les taux officiels ne sont pas publiés.</p>`;
    }

    function stats(item) {
        const values = [
            ['Dégâts tête', item.headDamage], ['Dégâts corps', item.bodyDamage], ['Dégâts membres', item.limbDamage],
            ['Cadence', item.rof ? `${item.rof} RPM` : '—'], ['Vélocité', item.velocity ? `${item.velocity} studs/s` : '—'],
            ['Fin dégâts max.', item.range ? `${item.range} studs` : '—'], ['Fin dégâts min.', item.minRange ? `${item.minRange} studs` : '—'],
            ['Précision visée', item.accuracy == null ? '—' : `${item.accuracy}%`], ['Précision hanche', item.hipfire == null ? '—' : `${item.hipfire}%`],
            ['Contrôle du recul', item.recoil == null ? '—' : `${item.recoil}%`], ['Chargeur(s)', item.mags || '—'],
            ['Capacité max.', item.capacity || '—'], ['Recharge', item.reloadTime ? `${item.reloadTime} s` : '—'],
            ['Taille inventaire', item.size || '—'], ['Tier', item.tier || '—']
        ];
        return `<div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">${values.map(([label, value]) => `<div class="rounded-lg border border-tactical-border bg-tactical-bg/70 p-2.5"><span class="block text-[9px] font-bold uppercase tracking-wider text-tactical-muted">${esc(label)}</span><b class="mt-1 block text-sm text-white">${esc(value)}</b></div>`).join('')}</div>`;
    }

    function detail(item) {
        const info = grade(item);
        return `<div class="pr-10">
            <div class="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-center">
                <div>${weaponImage(item, 'lg')}</div>
                <div>
                    <div class="mb-2 flex flex-wrap items-center gap-2">${rarityBadge(item)}<span class="rounded-md border border-tactical-border px-2 py-1 text-[10px] font-bold text-white/80">${esc(info.label)}</span><span class="rounded-md border border-tactical-border px-2 py-1 text-[10px] font-mono text-white/80">Tier ${esc(item.tier || '—')}</span></div>
                    <h2 class="text-2xl font-extrabold text-white">${esc(item.name)}</h2>
                    <p class="mt-1 text-xs text-tactical-muted">${esc(item.category)} · ${esc(item.caliber || 'Calibre non précisé')} · ${esc(item.fireMode || 'Mode inconnu')}</p>
                    <p class="mt-3 text-sm leading-relaxed text-white/80">${esc(item.description || 'Aucune description disponible.')}</p>
                </div>
            </div>
            <h3 class="mb-2 mt-6 text-sm font-extrabold uppercase tracking-wider text-tactical-accent">Caractéristiques</h3>${stats(item)}
            <div class="mt-5 grid gap-3 md:grid-cols-2">
                <section class="rounded-xl border border-tactical-border bg-tactical-bg/50 p-4"><h3 class="text-sm font-extrabold text-white">Où la trouver</h3><p class="mt-2 text-xs leading-relaxed text-white/80">${esc(item.loot || info.detail)}</p></section>
                <section class="rounded-xl border border-tactical-border bg-tactical-bg/50 p-4"><h3 class="text-sm font-extrabold text-white">Compatibilité</h3><p class="mt-2 text-xs leading-relaxed text-white/80">Accessoires : ${esc(item.attach || 'Aucun accessoire documenté')}<br>Chargeurs : ${esc(item.mags || 'Non précisés')}<br>Classe de loot : ${esc(info.label)}</p></section>
            </div>
            <section class="mt-4 rounded-xl border border-tactical-border bg-tactical-bg/50 p-3"><h3 class="text-[10px] font-extrabold uppercase tracking-wider text-tactical-muted">Source &amp; fiabilité</h3>${sourceBadges(item)}<p class="mt-2 text-[10px] text-tactical-muted">Le wiki est communautaire. L’absence du badge « estimée » ne constitue pas une confirmation officielle de chaque statistique.</p></section>
        </div>`;
    }

    function renderResults() {
        const results = document.getElementById('weapon-guide-results');
        if (!results) return;
        const all = weapons();
        const list = ordered(all.filter(matches));
        results.innerHTML = `
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 class="text-lg font-extrabold text-white">Catalogue des armes</h3><span class="rounded-full border border-tactical-border bg-tactical-card px-2.5 py-1 font-mono text-xs text-tactical-muted">${list.length} / ${all.length} arme(s)</span></div>
            <div class="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">${list.length ? list.map(card).join('') : '<p class="col-span-full rounded-xl border border-dashed border-tactical-border p-8 text-center text-sm text-tactical-muted">Aucune arme trouvée. Essaie une autre recherche ou un autre filtre.</p>'}</div>`;
    }

    function renderGrid() {
        const root = document.getElementById('weapon-guide-root');
        if (!root) return;
        const all = weapons();
        const categories = [...new Set(all.map(item => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b));
        const categoryButtons = ['Tous', ...categories].map(name => `<button type="button" data-wg-category="${esc(name)}" aria-pressed="${category === name}" class="rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${category === name ? 'border-tactical-accent bg-tactical-accent text-tactical-bg' : 'border-tactical-border bg-tactical-card text-tactical-muted hover:border-tactical-accent/60 hover:text-white'}">${esc(name)} <span class="ml-1 font-mono opacity-60">${name === 'Tous' ? all.length : all.filter(item => item.category === name).length}</span></button>`).join('');
        root.innerHTML = `
            <div class="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                ${[['1', 'Choisis ton arme', 'Parcours les catégories ou cherche par nom, calibre, grade ou lieu de loot.'], ['2', 'Compare les caractéristiques', 'Dégâts, cadence, capacité, portée et compatibilité sont réunis sur chaque fiche.'], ['3', 'Suis le grade de loot', 'Le grade t’indique les zones à fouiller ; les armes rares se trouvent dans les lieux plus risqués.']].map(([n, title, text]) => `<article class="flex gap-3 rounded-2xl border border-tactical-border bg-tactical-card p-4"><span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tactical-accent font-extrabold text-tactical-bg">${n}</span><div><h3 class="text-sm font-extrabold text-white">${title}</h3><p class="mt-1 text-xs text-white/70">${text}</p></div></article>`).join('')}
            </div>
            <div class="mb-3 flex flex-col gap-2 md:flex-row">
                <input id="weapon-guide-search" type="search" aria-label="Rechercher une arme ou un lieu de loot" value="${esc(query)}" placeholder="Chercher une arme ou un lieu (ex. : M4A1, 5.56, militaire, Faris)…" class="min-w-0 flex-1 rounded-xl border border-tactical-border bg-tactical-card px-4 py-2.5 text-sm text-white placeholder:text-tactical-muted focus:border-tactical-accent focus:outline-none">
                <select id="weapon-guide-sort" aria-label="Trier les armes" class="rounded-xl border border-tactical-border bg-tactical-card px-3 py-2.5 text-sm text-white focus:border-tactical-accent focus:outline-none">
                    <option value="common" ${sort === 'common' ? 'selected' : ''}>Trier : le plus courant</option>
                    <option value="rare" ${sort === 'rare' ? 'selected' : ''}>Trier : le plus rare</option>
                    <option value="damage" ${sort === 'damage' ? 'selected' : ''}>Trier : dégâts tête</option>
                    <option value="rate" ${sort === 'rate' ? 'selected' : ''}>Trier : cadence</option>
                    <option value="capacity" ${sort === 'capacity' ? 'selected' : ''}>Trier : capacité</option>
                    <option value="name" ${sort === 'name' ? 'selected' : ''}>Trier : A → Z</option>
                </select>
            </div>
            <div class="mb-5 flex flex-wrap gap-1.5">${categoryButtons}</div>
            <div class="mb-6">
                <div class="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 class="text-lg font-extrabold text-white">Rareté globale</h3><button type="button" data-wg-rarity="Toutes" class="text-[11px] font-bold text-tactical-accent hover:underline">${rarity === 'Toutes' ? 'Toutes les raretés' : 'Effacer le filtre'}</button></div>
                ${raritySummary(all)}
            </div>
            <div id="weapon-guide-results"></div>
            <section class="mb-8"><h3 class="mb-2 text-lg font-extrabold text-white">Comprendre les grades de loot</h3><p class="mb-3 text-xs leading-relaxed text-tactical-muted">Le grade décrit la classe de spawn de l’arme, pas sa puissance ni une chance exacte d’apparition. Les catégories Civil, Police, Surplus, Militaire, Soviet, SF et Spécial indiquent surtout les endroits à fouiller.</p>${gradesBlock(all)}</section>
            <section class="mb-6"><h3 class="mb-2 text-lg font-extrabold text-white">Où chercher et quels contenants inspecter</h3>${lootTips()}</section>
            <p class="text-[10px] text-tactical-muted">Données et images : <a class="underline hover:text-tactical-accent" href="https://roblox-apocalypse-rising.fandom.com/wiki/Weapons_(Apocalypse_Rising_2)" target="_blank" rel="noopener noreferrer">wiki communautaire Apocalypse Rising 2</a>. Les spawns et statistiques évoluent avec les mises à jour du jeu.</p>`;
        renderResults();
    }

    function open(id) {
        const item = weapons().find(entry => entry.id === id);
        if (!item) return;
        openId = id;
        const modal = document.getElementById('weapon-guide-modal');
        document.getElementById('weapon-guide-modal-body').innerHTML = detail(item);
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        modal.querySelector('.weapon-guide-modal-box').scrollTop = 0;
    }

    function close() {
        openId = null;
        const modal = document.getElementById('weapon-guide-modal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    function render() {
        const root = document.getElementById('weapon-guide-root');
        if (!root) return;
        if (!root.dataset.ready) {
            root.dataset.ready = '1';
            root.addEventListener('input', event => {
                if (event.target.id === 'weapon-guide-search') {
                    query = event.target.value;
                    renderResults();
                }
            });
            root.addEventListener('change', event => {
                if (event.target.id === 'weapon-guide-sort') {
                    sort = event.target.value;
                    renderResults();
                }
            });
            root.addEventListener('click', event => {
                const compare = event.target.closest('[data-wg-compare]');
                if (compare) {
                    if (typeof toggleCompare !== 'function') return;
                    toggleCompare(compare.dataset.wgCompare);
                    renderResults();
                    return;
                }
                const target = event.target.closest('[data-wg-open],[data-wg-category],[data-wg-rarity]');
                if (!target) return;
                if (target.dataset.wgOpen) return open(target.dataset.wgOpen);
                if (target.dataset.wgCategory) category = target.dataset.wgCategory;
                if (target.dataset.wgRarity) rarity = target.dataset.wgRarity;
                renderGrid();
            });
            const modal = document.getElementById('weapon-guide-modal');
            modal.addEventListener('click', event => {
                if (event.target === modal || event.target.closest('[data-wg-close]')) close();
            });
            document.addEventListener('keydown', event => {
                if (event.key === 'Escape' && openId) close();
            });
        }
        renderGrid();
    }

    window.AR2WeaponsGuide = { render, count: () => weapons().length, open };
})();
