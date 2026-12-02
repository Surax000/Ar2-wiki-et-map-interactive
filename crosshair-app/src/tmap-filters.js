(function (root, factory) {
    const filters = factory();
    if (typeof module === 'object' && module.exports) module.exports = filters;
    else root.AR2TmapFilters = filters;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    const CATEGORIES = [
        { id: 'ville', label: 'Villes' },
        { id: 'militaire', label: 'Zones militaires / OTAN' },
        { id: 'poi', label: "Points d'intérêt et bâtiments" },
        { id: 'cache', label: 'Lieux cachés' },
        { id: 'aleatoire', label: 'Événements aléatoires' },
        { id: 'saison', label: 'Lieux saisonniers' },
        { id: 'infecte', label: 'Infectés spéciaux' },
        { id: 'sovietique', label: 'Lieux soviétiques' },
        { id: 'vehicule', label: 'Véhicules et réparation' },
        { id: 'perso', label: 'Armes et lieux perso' }
    ];
    const EVENT_FAMILIES = [
        { id: 'militaire', label: 'Militaire / OTAN' },
        { id: 'sovietique', label: 'Soviétique' },
        { id: 'police', label: 'Police' },
        { id: 'civil', label: 'Civil' },
        { id: 'divers', label: 'Divers / rare' }
    ];
    const DEFAULT_CATEGORIES = Object.fromEntries(CATEGORIES.map(category => [category.id, true]));
    const DEFAULT_FAMILIES = Object.fromEntries(EVENT_FAMILIES.map(family => [family.id, true]));
    const DEFAULT_FLAGS = { bld: true, hidden: true, custom: true, route: true, labels: true };
    const DEFAULT_MODES = { favoritesOnly: false, hideVisited: false };

    function defaults() {
        return {
            ...DEFAULT_FLAGS,
            ...DEFAULT_MODES,
            categories: { ...DEFAULT_CATEGORIES },
            families: { ...DEFAULT_FAMILIES },
            marks: {}
        };
    }

    function merge(current, incoming) {
        const previous = current && typeof current === 'object' ? current : {};
        const patch = incoming && typeof incoming === 'object' ? incoming : {};
        const settings = Object.assign(defaults(), previous, patch);
        settings.categories = Object.assign({}, DEFAULT_CATEGORIES, previous.categories || {}, patch.categories || {});
        settings.families = Object.assign({}, DEFAULT_FAMILIES, previous.families || {}, patch.families || {});
        const marks = Object.assign({}, previous.marks || {});
        Object.entries(patch.marks || {}).forEach(([id, mark]) => {
            marks[id] = Object.assign({}, marks[id] || {}, mark || {});
        });
        settings.marks = normalizeMarks(marks);
        for (const category of CATEGORIES) {
            if (typeof settings.categories[category.id] !== 'boolean') settings.categories[category.id] = true;
        }
        for (const family of EVENT_FAMILIES) {
            if (typeof settings.families[family.id] !== 'boolean') settings.families[family.id] = true;
        }
        for (const flag of Object.keys(DEFAULT_FLAGS)) settings[flag] = settings[flag] !== false;
        for (const mode of Object.keys(DEFAULT_MODES)) settings[mode] = !!settings[mode];
        delete settings.events;
        return settings;
    }

    function normalizeMarks(value) {
        const marks = {};
        Object.entries(value && typeof value === 'object' ? value : {}).slice(-500).forEach(([id, mark]) => {
            if (!id || id.length > 80 || !mark || typeof mark !== 'object') return;
            const normalized = { favorite: !!mark.favorite, visited: !!mark.visited };
            if (normalized.favorite || normalized.visited) marks[id] = normalized;
        });
        return marks;
    }

    function visible(point, settings) {
        if (!point) return false;
        const options = settings || defaults();
        const categories = options.categories || DEFAULT_CATEGORIES;
        const kind = point.kind || 'loc';
        if (point.cat && categories[point.cat] === false) return false;
        const mark = options.marks && options.marks[point.id] || {};
        if (options.favoritesOnly && !mark.favorite) return false;
        if (options.hideVisited && mark.visited) return false;

        if (kind === 'loc') return ((point.cat !== 'cache' && !point.hidden) || options.hidden);
        if (kind === 'custom') return options.custom && categories.perso !== false;
        if (kind === 'veh') return true;
        if (kind === 'bld') return options.bld;
        if (kind === 'event') {
            const families = options.families || DEFAULT_FAMILIES;
            return families[point.family || 'divers'] !== false;
        }
        return kind === 'season' || kind === 'infected';
    }

    function forWorld(points, world, settings) {
        return (Array.isArray(points) ? points : [])
            .filter(point => (point.world || 'halsey') === world && visible(point, settings));
    }

    function search(points, world, query, settings) {
        const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
        const needle = normalize(query).trim();
        if (needle.length < 2) return [];
        return (Array.isArray(points) ? points : [])
            .filter(point => point && point.id && (point.world || 'halsey') === world)
            .filter(point => normalize([point.name, point.catLabel, point.island].concat(point.alias || []).filter(Boolean).join(' ')).includes(needle))
            .slice(0, 30)
            .map(point => {
                const mark = settings && settings.marks && settings.marks[point.id] || {};
                return {
                    id: point.id,
                    name: point.name,
                    category: point.catLabel || point.cat,
                    kind: point.kind || 'loc',
                    favorite: !!mark.favorite,
                    visited: !!mark.visited
                };
            });
    }

    return { CATEGORIES, EVENT_FAMILIES, defaults, merge, visible, forWorld, search };
});
