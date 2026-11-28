(() => {
    const offlineBanner = document.getElementById('offline-banner');
    const updateOfflineStatus = () => {
        if (offlineBanner) offlineBanner.classList.toggle('hidden', navigator.onLine);
    };
    updateOfflineStatus();
    window.addEventListener('online', updateOfflineStatus);
    window.addEventListener('offline', updateOfflineStatus);

    const freshness = document.getElementById('data-freshness');
    if (freshness) {
        fetch('./data-version.json?v=20261121', { cache: 'no-store' })
            .then(response => {
                if (!response.ok) throw new Error(`Impossible de charger la version des données (${response.status}).`);
                return response.json();
            })
            .then(meta => {
                if (!meta.revision || !meta.snapshotDate || !meta.notice) {
                    throw new Error('Le manifeste de version des données est incomplet.');
                }
                freshness.textContent = `Données ${meta.revision} — snapshot du ${meta.snapshotDate}. ${meta.notice}`;
            })
            .catch(error => {
                console.error('AR2 : statut des données indisponible.', error);
                freshness.textContent = 'Statut de fraîcheur des données indisponible.';
            });
    }

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./service-worker.js')
                .catch(error => console.error('AR2 : enregistrement hors ligne impossible.', error));
        });
    }

    // Skin Creator: mount the 3D preview only in its existing beta panel.
    const skinSection = document.getElementById('skincreator-section');
    if (skinSection) {
        const previewArticle = Array.from(skinSection.querySelectorAll('article')).find(article =>
            article.textContent.includes('Aperçu du personnage')
        );
        const previewPanel = previewArticle && previewArticle.querySelectorAll(':scope > div')[1];
        if (previewPanel) {
            previewPanel.className = 'overflow-hidden rounded-xl border border-tactical-border bg-tactical-bg/70';
            previewPanel.innerHTML = `
                <div id="skin-model-viewer" class="h-[420px] min-h-[310px] w-full touch-pan-y"></div>
                <div id="skincreator-controls" class="grid gap-3 border-t border-tactical-border p-3 sm:grid-cols-2">
                    <div>
                        <p class="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-300">Couleur de peau</p>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" data-skin-color="#f6d7b8" aria-label="Peau claire" aria-pressed="false" class="h-8 w-8 rounded-full border-2 border-white/50" style="background:#f6d7b8"></button>
                            <button type="button" data-skin-color="#d9a078" aria-label="Peau beige" aria-pressed="false" class="h-8 w-8 rounded-full border-2 border-white/50" style="background:#d9a078"></button>
                            <button type="button" data-skin-color="#a96f4d" aria-label="Peau mate" aria-pressed="false" class="h-8 w-8 rounded-full border-2 border-white/50" style="background:#a96f4d"></button>
                            <button type="button" data-skin-color="#70452f" aria-label="Peau foncée" aria-pressed="false" class="h-8 w-8 rounded-full border-2 border-white/50" style="background:#70452f"></button>
                            <button type="button" data-skin-color="#3d2922" aria-label="Peau très foncée" aria-pressed="false" class="h-8 w-8 rounded-full border-2 border-white/50" style="background:#3d2922"></button>
                            <label class="flex items-center gap-2 rounded-lg border border-tactical-border px-2 py-1 text-[10px] font-bold text-white">
                                Personnalisée
                                <input id="skin-custom-color" type="color" value="#a96f4d" aria-label="Choisir une couleur de peau" class="h-7 w-8 cursor-pointer rounded bg-transparent">
                            </label>
                        </div>
                    </div>
                    <div>
                        <p class="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-300">Visage</p>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" data-face-style="classic" aria-pressed="true" class="rounded-lg border border-tactical-border px-3 py-2 text-[10px] font-bold text-white hover:border-purple-400">Classique</button>
                            <button type="button" data-face-style="smile" aria-pressed="false" class="rounded-lg border border-tactical-border px-3 py-2 text-[10px] font-bold text-white hover:border-purple-400">Sourire</button>
                            <button type="button" data-face-style="closed" aria-pressed="false" class="rounded-lg border border-tactical-border px-3 py-2 text-[10px] font-bold text-white hover:border-purple-400">Yeux fermés</button>
                        </div>
                    </div>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 border-t border-tactical-border px-3 py-2">
                    <p id="skin-model-status" class="text-[11px] text-emerald-300" aria-live="polite">Chargement de l’aperçu 3D…</p>
                    <button id="skin-model-reset" type="button" class="rounded-lg border border-tactical-border px-3 py-1.5 text-[10px] font-bold text-white hover:border-purple-400">Réinitialiser la vue</button>
                </div>`;
            import('./project/skincreator-viewer.js').catch(error =>
                console.error('AR2 Skin Creator : impossible de charger le visualiseur 3D.', error)
            );
        }
    }

})();