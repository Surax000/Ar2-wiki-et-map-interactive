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