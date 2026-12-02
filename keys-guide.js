/* Reference guide for room keys, keycards, and utility keys. */
(function () {
    'use strict';

    const SOURCES = {
        techwiser: {
            label: 'TechWiser — guide communautaire',
            url: 'https://techwiser.com/apocalypse-rising-2-secret-key-room-locations/'
        },
        video: {
            label: 'Vidéo communautaire',
            url: 'https://www.youtube.com/watch?v=kMaywxux9cg'
        },
        trinity: {
            label: 'Reddit — guide communautaire Trinity',
            url: 'https://www.reddit.com/r/ApocalypseRising/comments/1wjiqw8/guide_how_to_use_the_trinity_keycard_location/'
        },
        wiki: {
            label: 'Wiki communautaire — objets utilitaires',
            url: 'https://apocalypserising2wiki.wiki/en/guides/apocalypse-rising-2-where-to-spawn/'
        },
        ar2wiki: {
            label: 'Wiki AR2 — fiche des clefs',
            url: 'https://roblox-apocalypse-rising.fandom.com/wiki/Key'
        }
    };

    function wikiImage(filename, shard, revision, scaled) {
        const base = `https://static.wikia.nocookie.net/roblox-apocalypse-rising/images/${shard}/${filename}/revision/latest`;
        return {
            url: `${base}${scaled === false ? '' : '/scale-to-width-down/256'}?cb=${revision}`,
            source: `https://roblox-apocalypse-rising.fandom.com/wiki/File:${filename}`
        };
    }

    const KEYS = [
        {
            id: 'nas-garage-keycard',
            name: 'Military Airfield Garage Keycard',
            aliases: ['NAS Garage Keycard'],
            image: wikiImage('NAS_Garage_Keycard.webp', '6/65', '20261106060022'),
            group: 'keycard',
            room: 'Petit garage du Naval Air Station (NAS).',
            spawn: ['Spawn fixe à Beaufort, près de University.', 'Drop d’infectés à Fairview et Salem.'],
            loot: ['Humvee renforcé et pièces de réparation automobile.', 'Utilities, caisses d’armes, accessoires, supplies et vêtements militaires.'],
            sources: ['techwiser', 'video']
        },
        {
            id: 'nas-armory-keycard',
            name: 'Military Airfield Armory Keycard',
            aliases: ['NAS Keycard'],
            image: wikiImage('NAS_Armory_Keycard.webp', '3/39', '20261117231157'),
            group: 'keycard',
            room: 'Armurerie Special Forces du Naval Air Station (NAS).',
            spawn: ['Spawn fixe à University et Magnolia Pier.', 'Drop d’infectés à Ashland.'],
            loot: ['Caisses d’armes, caisses Military et Special Forces, utilities, accessoires et supplies.', 'Les guides communautaires la décrivent comme un des meilleurs stocks militaires.'],
            sources: ['techwiser', 'video']
        },
        {
            id: 'ashland-hospital-keycard',
            name: 'Ashland Hospital Keycard',
            aliases: ['Doctor’s Keycard'],
            image: wikiImage('Hospital_Keycard.webp', 'a/a9', '20261117021621'),
            group: 'keycard',
            room: 'Réserve médicale de l’hôpital d’Ashland.',
            spawn: ['Drop d’infectés uniquement : Beaufort et environs d’Ashland.'],
            loot: ['Medkits, bandages, health boosters, EMS medkits, medical dart revolver et transfusion bag.'],
            sources: ['techwiser', 'video']
        },
        {
            id: 'bank-deposit-box-key',
            name: 'Bank Deposit Box Key',
            aliases: ['Bank Key'],
            group: 'room',
            room: 'Un coffre de dépôt dans le coffre-fort de la banque d’Ashland ou de Beaufort; la même clé est rapportée utilisable dans les deux banques.',
            spawn: ['Drop d’infectés près de University.'],
            loot: ['Utilities, armes à feu et de mêlée, accessoires, vêtements rares, autres clés et l’objet Cash (emote).'],
            sources: ['techwiser', 'video']
        },
        {
            id: 'costume-trunk-key',
            name: 'Costume Trunk Key',
            aliases: [],
            image: wikiImage('Costume_Trunk_Key.webp', '5/5d', '20261111051339'),
            group: 'room',
            room: 'Malle de l’entrepôt de cinéma (Film Warehouse) à Fairview.',
            spawn: ['Drop d’infectés à Beaufort et Magnolia.', 'Conteneurs à Huron.'],
            loot: ['Grande sélection de vêtements rares et de costumes cosmétiques.'],
            sources: ['techwiser', 'video']
        },
        {
            id: 'arcade-basement-key',
            name: 'Arcade Basement Room Key',
            aliases: ['Fairview Arcade Key'],
            image: wikiImage('Arcade_Key.webp', 'f/fc', '20261106221433', false),
            group: 'room',
            room: 'Sous-sol de l’arcade de Fairview.',
            spawn: ['Drop d’infectés près du Regional Airport.', 'Conteneurs à la Radio Station, près du Lighthouse et au Junkyard.'],
            loot: ['Nourriture, vêtements, sacs à dos et Steel Long Sword.'],
            sources: ['techwiser']
        },
        {
            id: 'hustlers-car-trunk-key',
            name: 'Hustler’s Car Trunk Key',
            aliases: ['Hustler’s Trunk Key'],
            image: wikiImage('Hustler_Trunk_Key.webp', 'e/e0', '20261112215032'),
            group: 'room',
            room: 'Coffre d’une voiture au commissariat d’Ashland (Ashland Police Department).',
            spawn: ['Spawn fixe à Fairview.'],
            loot: ['Un accessoire d’arme et des pièces de la tenue cosmétique Hustler.'],
            sources: ['techwiser']
        },
        {
            id: 'magtac-key',
            name: 'MagTac Key',
            aliases: ['MagTac Private Office Key'],
            image: wikiImage('MagTac_Key.webp', 'b/b8', '20261117230957'),
            group: 'room',
            room: 'Bureau privé MagTac à Magnolia.',
            spawn: ['Événements aléatoires : Beaufort, Junkyard, Ashland, près d’Eden, Huron et près de Magnolia.'],
            loot: ['AA-12 Combat Shotgun, angled foregrip, munitions, accessoires d’armes et supplies tactiques.'],
            sources: ['techwiser', 'video']
        },
        {
            id: 'soviet-cave-safe-key',
            name: 'Soviet Cave Safe Key',
            aliases: [],
            image: wikiImage('Cave_Key.webp', 'c/c1', '20261115192742'),
            group: 'room',
            room: 'Coffre-fort de la grotte soviétique près de l’Observatory.',
            spawn: ['Spawns fixes rapportés : Water Treatment Plant (2), Radio Station, près du Destroyer Shipwreck, Lighthouse, Casino et Mansion.', 'Événements aléatoires rapportés : Ranger Station, Water Treatment Plant, Swamp et Mansion.'],
            loot: ['Armes soviétiques (dont AS Val selon les guides), utilities, matériel médical, accessoires et grenades.'],
            note: 'Le contenu exact n’est pas confirmé officiellement; information communautaire.',
            sources: ['techwiser', 'video']
        },
        {
            id: 'jrotc-camp-basement-key',
            name: 'JROTC Camp Basement Key',
            aliases: [],
            image: wikiImage('JROTC_Basement_Key.webp', '8/8c', '20261106221556'),
            group: 'room',
            room: 'Sous-sol du camp JROTC.',
            spawn: ['Deux spawns au Naval Air Station et un près de la Geothermal Power Plant.'],
            loot: ['Utilities, supplies, EMS medkits, medical dart revolvers, vêtements, armes et grenades (M67, Mk 2, RGD-5, F1).'],
            sources: ['techwiser']
        },
        {
            id: 'soviet-mansion-comms-key',
            name: 'Soviet Mansion Comms Room Key',
            aliases: ['Mansion Door Key'],
            image: wikiImage('Mansion_Key.webp', '4/41', '20261114154722'),
            group: 'room',
            room: 'Salle de communication du Mansion.',
            spawn: ['Spawns fixes rapportés : près de l’Observatory, Water Treatment Plant (2), Halsey Island, Lighthouse, près du Casino et Coastal Bunkers.', 'Événements aléatoires rapportés : près de l’Observatory, Water Treatment Plant, Magnolia, Swamp et Mansion.'],
            loot: ['AS Val, vêtements soviétiques rares, accessoires, supplies, armes supplémentaires et grenades.'],
            note: 'Le guide communautaire recense jusqu’à 12 points de spawn; ils peuvent varier avec les mises à jour.',
            sources: ['techwiser']
        },
        {
            id: 'huron-general-store-key',
            name: 'Huron General Store Key',
            aliases: [],
            group: 'room',
            room: 'Remise derrière le magasin général de Huron.',
            spawn: ['Drop d’infectés près de Ranger Station, Water Treatment Plant, Radio Station, Naval Air Station et Salem.'],
            loot: ['Matériel de Seconde Guerre mondiale, dont le fusil M1918 BAR, munitions et supplies générales.'],
            sources: ['techwiser']
        },
        {
            id: 'bountyfields-key',
            name: 'Bountyfields Key',
            aliases: [],
            image: wikiImage('Bountyfields_Key.webp', 'f/fa', '20261114154644'),
            group: 'room',
            room: 'Bunker de Bountyfields, près d’Eden.',
            spawn: ['Spawns fixes rapportés à Fairview et Junkyard.', 'Drop d’infectés près du Naval Air Station.'],
            loot: ['Sélection d’armes à feu, munitions, utilities, grands sacs à dos, accessoires et M60 monté au mur.'],
            sources: ['techwiser']
        },
        {
            id: 'militia-commander-quarters-key',
            name: 'Militia Commander Quarters Key',
            aliases: [],
            image: wikiImage('Militia_Commander_Quarters_Key.webp', '5/58', '20261004011350'),
            group: 'room',
            room: 'Quartier du commandant dans les Coastal Bunkers.',
            spawn: ['Spawns fixes rapportés près de l’Observatory, à l’Observatory, près de Fairview et près du Destroyer Shipwreck.', 'Événements aléatoires rapportés : Ranger Station, Halsey Island, Fairview et Lighthouse.'],
            loot: ['Équipement de commandant milicien, armes, vêtements rares et supplies militaires.'],
            note: 'Le détail du contenu est peu documenté et reste communautaire.',
            sources: ['techwiser']
        },
        {
            id: 'militia-commander-safe-key',
            name: 'Militia Commander Safe Key',
            aliases: [],
            image: wikiImage('Militia_Safe_Key.webp', 'f/fe', '20261010180201'),
            group: 'room',
            room: 'Coffre-fort du commandant dans les Coastal Bunkers.',
            spawn: ['Spawns fixes rapportés à l’Observatory (2) et près du Water Treatment Plant.', 'Événements aléatoires rapportés : Ranger Station, Halsey Island, Water Treatment Plant, Lighthouse et Magnolia.'],
            loot: ['Matériel militaire de commandant, armes, vêtements rares et supplies.'],
            note: 'Le détail du contenu est peu documenté et reste communautaire.',
            sources: ['techwiser']
        },
        {
            id: 'trinity-laboratory-keycard',
            name: 'Trinity Laboratory Access Keycard',
            aliases: ['Trinity Lab Keycard'],
            image: wikiImage('Trinity_Keycard.png', '3/30', '20260918181841'),
            group: 'special',
            room: 'Trinity Laboratory au Trinity HQ, derrière la grande porte double endommagée; la carte est consommée à l’usage.',
            spawn: ['Kin Central Tower, 2e étage, sur un bureau.', 'Kin Bunker, première salle à droite, entre les caisses.', 'Hôpital de Kin, comptoir à gauche de l’accueil.', 'Sommet de l’Old Fort, dans la partie effondrée.', 'Military Outpost : tours de garde et derniers étages des deux bâtiments verts à deux étages.', 'Trinity HQ : comptoir du bâtiment arrière gauche.'],
            loot: ['Cosmétiques exclusifs Trinity Guardian, matériel rare et loot de haut niveau.'],
            note: 'Emplacements et contenu rapportés par une source communautaire, à confirmer en jeu.',
            sources: ['trinity']
        },
        {
            id: 'lockpick',
            name: 'Lockpick',
            aliases: ['Crochet', 'Crochets'],
            group: 'utility',
            room: 'Outil utilitaire; peut servir à forcer certaines serrures simples.',
            spawn: ['Notamment dans les commissariats de police, avec la radio (source communautaire).'],
            loot: ['Ouvre certaines serrures simples; ne remplace pas une clé de salle dédiée.'],
            sources: ['wiki']
        },
        {
            id: 'handcuff-key',
            name: 'Handcuff Key',
            aliases: ['Clé de menottes'],
            group: 'utility',
            room: 'Outil utilitaire pour ouvrir des menottes.',
            spawn: ['Notamment dans les commissariats de police, avec la radio (source communautaire).'],
            loot: ['Permet de déverrouiller des menottes.'],
            sources: ['wiki']
        }
    ];

    const GROUPS = [
        { id: 'all', label: 'Toutes' },
        { id: 'keycard', label: 'Keycards' },
        { id: 'room', label: 'Clefs de salle' },
        { id: 'special', label: 'Accès spécial' },
        { id: 'utility', label: 'Utilitaires' }
    ];
    const GROUP_LABELS = {
        keycard: 'Keycard',
        room: 'Clef de salle',
        special: 'Accès spécial',
        utility: 'Outil utilitaire'
    };
    const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
    const normalize = value => String(value == null ? '' : value)
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let query = '';
    let filter = 'all';

    function sourceLinks(entry) {
        return entry.sources.map(id => {
            const source = SOURCES[id];
            return `<a class="text-tactical-accent underline hover:text-white" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)}</a>`;
        }).join('<span class="text-tactical-muted"> · </span>');
    }

    function keyCard(entry) {
        return `<article class="rounded-2xl border border-tactical-border bg-tactical-card p-4">
            <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="flex min-w-0 items-start gap-3">
                    ${entry.image
                        ? `<a href="${esc(entry.image.source)}" target="_blank" rel="noopener noreferrer" title="Voir le visuel sur le wiki" class="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-tactical-border bg-black/20"><img src="${esc(entry.image.url)}" alt="Visuel wiki : ${esc(entry.name)}" loading="lazy" decoding="async" class="h-full w-full object-contain p-1"></a>`
                        : '<div role="img" aria-label="Aucun visuel publié sur le wiki pour cette clef" class="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-tactical-border bg-black/10 p-2 text-center text-[9px] font-semibold text-tactical-muted">Visuel absent du wiki</div>'}
                    <div class="min-w-0"><h3 class="font-extrabold text-white">${esc(entry.name)}</h3>${entry.aliases.length ? `<p class="mt-1 text-[11px] text-tactical-muted">Aussi appelée : ${esc(entry.aliases.join(', '))}</p>` : ''}</div>
                </div>
                <span class="rounded-md border border-tactical-gold/40 bg-tactical-gold/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-tactical-gold">${GROUP_LABELS[entry.group]}</span>
            </div>
            <div class="mt-4 grid gap-3 md:grid-cols-2">
                <section class="rounded-xl border border-tactical-border/70 bg-tactical-bg/50 p-3"><h4 class="text-[10px] font-extrabold uppercase tracking-wider text-tactical-accent">Ouvre</h4><p class="mt-1 text-xs leading-relaxed text-white/80">${esc(entry.room)}</p></section>
                <section class="rounded-xl border border-tactical-border/70 bg-tactical-bg/50 p-3"><h4 class="text-[10px] font-extrabold uppercase tracking-wider text-tactical-accent">Où trouver la clef</h4><ul class="mt-1 list-disc space-y-1 pl-4 text-xs leading-relaxed text-white/80">${entry.spawn.map(place => `<li>${esc(place)}</li>`).join('')}</ul></section>
            </div>
            <section class="mt-3 rounded-xl border border-tactical-border/70 bg-tactical-bg/50 p-3"><h4 class="text-[10px] font-extrabold uppercase tracking-wider text-tactical-gold">Butin rapporté</h4><ul class="mt-1 list-disc space-y-1 pl-4 text-xs leading-relaxed text-white/80">${entry.loot.map(item => `<li>${esc(item)}</li>`).join('')}</ul></section>
            ${entry.note ? `<p class="mt-3 text-[11px] leading-relaxed text-tactical-muted">${esc(entry.note)}</p>` : ''}
            <div class="mt-3 border-t border-tactical-border/60 pt-2 text-[10px] leading-relaxed">${sourceLinks(entry)}</div>
        </article>`;
    }

    function renderResults(root) {
        const results = root.querySelector('#keys-results');
        const count = root.querySelector('#keys-count');
        const search = normalize(query.trim());
        const filtered = KEYS.filter(entry => {
            if (filter !== 'all' && entry.group !== filter) return false;
            const content = normalize([
                entry.name, entry.aliases.join(' '), entry.room, entry.spawn.join(' '),
                entry.loot.join(' '), entry.note, GROUP_LABELS[entry.group]
            ].filter(Boolean).join(' '));
            return content.includes(search);
        });

        count.textContent = `${filtered.length} / ${KEYS.length} clef(s) et carte(s)`;
        results.innerHTML = filtered.length
            ? filtered.map(keyCard).join('')
            : '<p class="col-span-full rounded-xl border border-dashed border-tactical-border p-8 text-center text-sm text-tactical-muted">Aucune clef trouvée. Essaie une autre recherche ou un autre filtre.</p>';

        root.querySelectorAll('[data-key-filter]').forEach(button => {
            const active = button.dataset.keyFilter === filter;
            button.setAttribute('aria-pressed', String(active));
            button.className = `rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${active ? 'border-tactical-accent bg-tactical-accent text-tactical-bg' : 'border-tactical-border bg-tactical-card text-tactical-muted hover:border-tactical-accent/60 hover:text-white'}`;
        });
    }

    function render() {
        const root = document.getElementById('keys-guide-root');
        if (!root) return;
        if (!root.dataset.ready) {
            root.dataset.ready = '1';
            root.addEventListener('input', event => {
                if (event.target.id !== 'keys-search') return;
                query = event.target.value;
                renderResults(root);
            });
            root.addEventListener('click', event => {
                const button = event.target.closest('[data-key-filter]');
                if (!button) return;
                filter = button.dataset.keyFilter;
                renderResults(root);
            });
        }

        root.innerHTML = `
            <div class="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                <article class="rounded-xl border border-tactical-border bg-tactical-card p-4"><b class="block text-2xl text-tactical-accent">14</b><span class="text-xs text-tactical-muted">salles et contenants Key Room rapportés</span></article>
                <article class="rounded-xl border border-tactical-border bg-tactical-card p-4"><b class="block text-2xl text-tactical-gold">15</b><span class="text-xs text-tactical-muted">clefs/keycards pour ces salles (dont 2 serrures au Coastal Bunkers)</span></article>
                <article class="rounded-xl border border-tactical-border bg-tactical-card p-4"><b class="block text-2xl text-white">18</b><span class="text-xs text-tactical-muted">objets listés avec Trinity Lab et outils utilitaires</span></article>
            </div>
            <p class="mb-4 rounded-xl border border-tactical-gold/30 bg-tactical-gold/5 p-3 text-xs leading-relaxed text-tactical-muted">Récapitulatif fondé sur les sources communautaires ci-dessous. Les lieux de spawn et contenus ne sont pas des taux garantis et peuvent changer; vérifie les détails en jeu. Les sources communautaires ne constituent pas une confirmation officielle du contenu exact.</p>
            <div class="mb-3 flex flex-col gap-2 md:flex-row">
                <input id="keys-search" type="search" aria-label="Rechercher une clef, une salle ou un lieu" placeholder="Chercher une clef, une salle ou un lieu (ex. : NAS, Huron, Trinity)…" class="min-w-0 flex-1 rounded-xl border border-tactical-border bg-tactical-card px-4 py-2.5 text-sm text-white placeholder:text-tactical-muted focus:border-tactical-accent focus:outline-none">
                <span id="keys-count" class="self-center rounded-full border border-tactical-border bg-tactical-card px-3 py-2 font-mono text-xs text-tactical-muted"></span>
            </div>
            <div class="mb-5 flex flex-wrap gap-1.5">${GROUPS.map(group => {
                const amount = group.id === 'all' ? KEYS.length : KEYS.filter(entry => entry.group === group.id).length;
                return `<button type="button" data-key-filter="${group.id}" aria-pressed="${group.id === filter}" class="rounded-lg border px-3 py-1.5 text-[11px] font-bold transition">${group.label} <span class="ml-1 font-mono opacity-60">${amount}</span></button>`;
            }).join('')}</div>
            <div id="keys-results" class="grid grid-cols-1 gap-4 xl:grid-cols-2"></div>
            <div class="mt-6 border-t border-tactical-border pt-3 text-[10px] leading-relaxed text-tactical-muted">
                Sources communautaires fournies : ${sourceLinks({ sources: ['ar2wiki', 'techwiser', 'video', 'trinity', 'wiki'] })}.
            </div>`;
        renderResults(root);
    }

    window.AR2Keys = { count: () => KEYS.length, data: KEYS, render };
})();
