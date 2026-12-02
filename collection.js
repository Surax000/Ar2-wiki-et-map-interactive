(function (root) {
    'use strict';

    const STORAGE_KEY = 'ar2_collection_v1';
    const normalize = value => String(value == null ? '' : value)
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const filterItems = (items, query, category) => {
        const q = normalize(query).trim();
        return items.filter(item => (!category || category === 'all' || item.category === category) &&
            (!q || normalize(`${item.name} ${item.category} ${item.search || ''}`).includes(q)));
    };
    const sanitizeOwned = (value, validIds) => {
        const valid = new Set(validIds);
        return new Set(Array.isArray(value) ? value.filter(id => typeof id === 'string' && valid.has(id)) : []);
    };
    const api = { filterItems, sanitizeOwned };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (!root.document) return;

    const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
    let catalog = [];
    let owned = new Set();
    let storageError = '';
    let query = '';
    let category = 'all';

    function buildCatalog() {
        const entries = [];
        if (typeof ALL_ITEMS !== 'undefined' && Array.isArray(ALL_ITEMS)) {
            ALL_ITEMS.filter(item => !item.custom).forEach(item => entries.push({
                id: `item:${item.id}`,
                name: item.name,
                category: item.category || item.group || 'Objets',
                kind: 'item',
                source: item,
                search: `${item.type || ''} ${item.sub || ''} ${item.group || ''}`
            }));
        }
        if (root.AR2Keys && Array.isArray(root.AR2Keys.data)) {
            root.AR2Keys.data.forEach(item => entries.push({
                id: `key:${item.id}`,
                name: item.name,
                category: 'Clefs',
                kind: 'key',
                source: item,
                search: `${(item.aliases || []).join(' ')} ${item.room || ''} ${item.group || ''}`
            }));
        }
        if (root.AR2Cos && Array.isArray(root.AR2Cos.DATA)) {
            root.AR2Cos.DATA.forEach(item => entries.push({
                id: `cosmetic:${item.id}`,
                name: item.n,
                category: 'Cosmétiques',
                kind: 'cosmetic',
                source: item,
                search: `${item.s || ''} ${item.c || ''} ${item.pcs || ''}`
            }));
        }
        return entries.filter(item => item.name && item.id);
    }

    function thumb(item) {
        if (item.kind === 'cosmetic' && root.AR2Cos) return root.AR2Cos.thumbnail(item.source);
        if (item.kind === 'key' && item.source.image) {
            return `<img src="${esc(item.source.image.url)}" alt="" loading="lazy" class="h-8 w-8 object-contain">`;
        }
        if (item.kind === 'item' && typeof itemImgInfo === 'function' && itemImgInfo(item.source.id) && typeof itemPic === 'function') {
            return itemPic(item.source.id);
        }
        return '<span class="flex h-8 w-8 items-center justify-center rounded-lg border border-tactical-border text-[10px] text-tactical-muted" aria-hidden="true">—</span>';
    }

    function loadOwned() {
        try {
            const value = JSON.parse(root.localStorage.getItem(STORAGE_KEY) || '[]');
            owned = sanitizeOwned(value, catalog.map(item => item.id));
        } catch (error) {
            console.error('AR2 : sauvegarde de collection illisible.', error);
            storageError = 'La sauvegarde locale est illisible; la collection démarre vide.';
            owned = new Set();
        }
    }

    function saveOwned() {
        try {
            root.localStorage.setItem(STORAGE_KEY, JSON.stringify([...owned]));
            storageError = '';
            return true;
        } catch (error) {
            console.error('AR2 : sauvegarde de collection impossible.', error);
            storageError = 'La sauvegarde locale est indisponible; les changements ne seront pas conservés après fermeture.';
            return false;
        }
    }

    function updateSummary() {
        const found = catalog.filter(item => owned.has(item.id)).length;
        const groups = [
            ['Total trouvé', found, catalog.length],
            ['Objets', catalog.filter(item => item.kind === 'item' && owned.has(item.id)).length, catalog.filter(item => item.kind === 'item').length],
            ['Clefs', catalog.filter(item => item.kind === 'key' && owned.has(item.id)).length, catalog.filter(item => item.kind === 'key').length],
            ['Cosmétiques', catalog.filter(item => item.kind === 'cosmetic' && owned.has(item.id)).length, catalog.filter(item => item.kind === 'cosmetic').length]
        ];
        document.getElementById('collection-summary').innerHTML = groups.map(([label, amount, total]) => `<div class="rounded-xl border border-tactical-border bg-tactical-bg p-2.5"><span class="block text-[9px] font-bold uppercase tracking-wider text-tactical-muted">${label}</span><b class="mt-1 block font-mono text-sm text-white">${amount}<span class="text-tactical-muted"> / ${total}</span></b></div>`).join('');
        document.getElementById('collection-badge').textContent = `${found}`;
        document.getElementById('collection-status').textContent = storageError || `${found} objet(s) trouvé(s) sur ${catalog.length}.`;
    }

    function renderResults() {
        const results = filterItems(catalog, query, category);
        const list = document.getElementById('collection-list');
        list.innerHTML = results.length ? results.map(item => `<label class="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-transparent bg-tactical-card/60 px-2.5 py-2 hover:border-tactical-accent/50">
            <input type="checkbox" data-collection-id="${esc(item.id)}" ${owned.has(item.id) ? 'checked' : ''} class="h-4 w-4 shrink-0 accent-tactical-accent" aria-label="Marquer ${esc(item.name)} comme trouvé">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-tactical-border bg-tactical-bg">${thumb(item)}</span>
            <span class="min-w-0 flex-1"><span class="block truncate text-xs font-bold ${owned.has(item.id) ? 'text-tactical-muted line-through' : 'text-white'}">${esc(item.name)}</span><span class="block truncate text-[10px] text-tactical-muted">${esc(item.category)}</span></span>
        </label>`).join('') : '<p class="col-span-full p-5 text-center text-xs text-tactical-muted">Aucun objet ne correspond à cette recherche.</p>';
        const status = document.getElementById('collection-status');
        status.textContent = `${results.length} résultat(s)${storageError ? ` · ${storageError}` : ''}`;
    }

    function open() {
        catalog = buildCatalog();
        loadOwned();
        const categories = [...new Set(catalog.map(item => item.category))].sort((a, b) => a.localeCompare(b));
        const select = document.getElementById('collection-category');
        select.innerHTML = '<option value="all">Toutes les catégories</option>' + categories.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('');
        category = 'all';
        query = '';
        document.getElementById('collection-search').value = '';
        updateSummary();
        renderResults();
        const modal = document.getElementById('collection-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.getElementById('collection-search').focus();
    }

    function close() {
        const modal = document.getElementById('collection-modal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    function init() {
        const modal = document.getElementById('collection-modal');
        if (!modal) return;
        catalog = buildCatalog();
        loadOwned();
        updateSummary();
        document.getElementById('collection-btn').addEventListener('click', open);
        document.getElementById('collection-close').addEventListener('click', close);
        document.getElementById('collection-search').addEventListener('input', event => {
            query = event.target.value;
            renderResults();
        });
        document.getElementById('collection-category').addEventListener('change', event => {
            category = event.target.value;
            renderResults();
        });
        modal.addEventListener('change', event => {
            const checkbox = event.target.closest('[data-collection-id]');
            if (!checkbox) return;
            if (checkbox.checked) owned.add(checkbox.dataset.collectionId);
            else owned.delete(checkbox.dataset.collectionId);
            saveOwned();
            updateSummary();
            renderResults();
        });
        modal.addEventListener('click', event => { if (event.target === modal) close(); });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !modal.classList.contains('hidden')) close();
        });
        root.AR2Collection = { open, close, count: () => owned.size };
    }

    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})(typeof window !== 'undefined' ? window : globalThis);
