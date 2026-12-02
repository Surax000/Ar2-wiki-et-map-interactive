const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = relativePath => fs.readFileSync(path.join(root, relativePath), 'utf8');
const datasetNames = ['WEAPONS_DATA', 'EXPLOSIVES_DATA', 'HEAL_ITEMS_DATA', 'ATTACHMENTS_DATA', 'BACKPACKS_DATA', 'FOOD_DATA'];
const dataContext = {};
vm.runInNewContext(
    `${read('site-data.js')}\nglobalThis.datasets = { ${datasetNames.join(', ')} };`,
    dataContext
);

test('catalog datasets contain named entries with unique IDs', () => {
    const allItems = datasetNames.flatMap(name => {
        const items = dataContext.datasets[name];
        assert.ok(Array.isArray(items), `${name} must be an array`);
        assert.ok(items.length > 0, `${name} must not be empty`);
        for (const item of items) {
            assert.equal(typeof item.id, 'string', `${name} entry must have an ID`);
            assert.ok(item.id.length > 0, `${name} entry ID must not be empty`);
            assert.equal(typeof item.name, 'string', `${name} entry must have a name`);
            assert.ok(item.name.length > 0, `${name} entry name must not be empty`);
        }
        return items;
    });

    assert.equal(new Set(allItems.map(item => item.id)).size, allItems.length, 'item IDs must be unique');
});

test('official placed-explosive update is documented without invented gameplay statistics', () => {
    const explosives = dataContext.datasets.EXPLOSIVES_DATA;
    assert.ok(explosives.length >= 13);
    const names = explosives.map(item => item.name);
    for (const name of ['C4', 'PMN-2', 'M14', 'TM-46', 'TM-72', 'M19', 'M18A1 Claymore', 'PSS-12 Mine Detector', 'M67 Frag Grenade', 'RGD-5 Frag Grenade', 'Mk 2 Frag Grenade', 'F1 Frag Grenade']) {
        assert.ok(names.includes(name), `missing documented explosive: ${name}`);
    }
    for (const item of explosives) {
        assert.equal(item.status, 'confirmed');
        assert.match(item.source, /^https:\/\//);
        assert.match(item.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
        assert.ok(!item.internalId, 'no unverified internal game ID');
        assert.ok(typeof item.stats === 'object');
        assert.match(item.image, /^https:\/\//);
    }
});

test('fragmentation grenades retain verified map and loot information', () => {
    const grenades = dataContext.datasets.EXPLOSIVES_DATA.filter(item => item.subcategory === 'Grenades à fragmentation');
    assert.equal(grenades.length, 4);
    for (const grenade of grenades) {
        assert.match(grenade.loot, /./);
        assert.equal(grenade.availableMaps.join(','), 'Halsey,Kin Flats');
    }
});

test('fragmentation grenade images use the bundled local assets', () => {
    const grenades = dataContext.datasets.EXPLOSIVES_DATA.filter(item => item.subcategory === 'Grenades à fragmentation');
    for (const grenade of grenades) {
        const imagePath = `img/items/${grenade.id}.webp`;
        assert.equal(grenade.image, `https://surax000.github.io/Ar2-wiki-et-map-interactive/${imagePath}`);
        assert.ok(fs.existsSync(path.join(root, imagePath)), `missing bundled image: ${imagePath}`);
    }

    const html = read('index.html');
    for (const id of grenades.map(grenade => grenade.id)) {
        assert.match(html, new RegExp(`'${id}': \\['${id}', \\d+, \\d+\\]`));
    }
});

test('every weapon image mapping points to a bundled local asset', () => {
    const html = read('index.html');
    const imageMapMatch = html.match(/const ITEM_IMG = (\{.*?\});\s*const ITEM_IMG_BASE/s);
    assert.ok(imageMapMatch, 'weapon image map must be present');
    const imageMap = JSON.parse(imageMapMatch[1]);

    for (const weapon of dataContext.datasets.WEAPONS_DATA) {
        const image = imageMap[weapon.id];
        assert.ok(image, `missing image mapping for ${weapon.id}`);
        assert.ok(fs.existsSync(path.join(root, 'img', 'items', `${image[0]}.webp`)), `missing image asset for ${weapon.id}`);
    }
});

test('every backpack in the inventory catalog has a bundled image', () => {
    const html = read('index.html');
    const imageMapMatch = html.match(/const ITEM_IMG = (\{.*?\});\s*const ITEM_IMG_BASE/s);
    assert.ok(imageMapMatch, 'item image map must be present');
    const imageMap = JSON.parse(imageMapMatch[1]);
    const expectedCapacities = new Map([
        [16, ['schoolbag']],
        [24, ['drawstring', 'briefcase', 'knapsack', 'large-schoolbag']],
        [32, ['college-pack', 'daypack']],
        [40, ['commercial-parachute', 'rifle-bag', 'rucksack-civ', 'us-recon', 'vintage-us-army', 'vintage-soviet', 'utility-safety', 'garbage-bag', 'pirate-rucksack', 'tan-us-recon', 'soviet-assault']],
        [48, ['guide-pack', 'guitar-case', 'hiking-pack', 'military-rucksack', 'military-parachute', 'weaved-basket', 'radio-pack', 'tan-us-rucksack', 'tan-mil-parachute']],
        [56, ['duffel-bag', 'rucksack', 'heavy-us-recon', 'heavy-us-rucksack', 'duffel', 'us-seabag', 'canvas-duffel', 'hard-suitcase', 'soft-suitcase', 'golden-duffel', 'magenta-duffel', 'spec-ops', 'maroon-duffel', 'tan-us-duffel', 'tan-heavy-rucksack', 'white-duffel', 'heavy-survey', 'kolobok']]
    ]);
    const capacitiesById = new Map([...expectedCapacities].flatMap(([capacity, ids]) => ids.map(id => [id, capacity])));
    assert.equal(capacitiesById.size, dataContext.datasets.BACKPACKS_DATA.length, 'every backpack should have an official capacity');

    for (const backpack of dataContext.datasets.BACKPACKS_DATA) {
        const image = imageMap[backpack.id];
        assert.ok(image, `missing image mapping for ${backpack.id}`);
        assert.ok(fs.existsSync(path.join(root, 'img', 'items', `${image[0]}.webp`)), `missing bundled image for ${backpack.id}`);
        const capacity = capacitiesById.get(backpack.id);
        assert.equal(backpack.capacity, capacity, `capacity should match the wiki for ${backpack.name}`);
        assert.deepEqual(Array.from(backpack.grid), [8, capacity / 8], `storage grid should fit the capacity for ${backpack.name}`);
        assert.equal(backpack.slots, capacity, `storage cell count should match capacity for ${backpack.name}`);
        assert.ok(backpack.description.includes(`Capacité ${capacity} cases · rangement 8x${capacity / 8}`), `description should distinguish storage from item size for ${backpack.name}`);
    }
});

test('keys guide lists every room key, special keycard, and utility key', () => {
    const context = { window: {} };
    vm.runInNewContext(read('keys-guide.js'), context);
    const keys = context.window.AR2Keys.data;
    const expectedIds = [
        'nas-garage-keycard', 'nas-armory-keycard', 'ashland-hospital-keycard',
        'bank-deposit-box-key', 'costume-trunk-key', 'arcade-basement-key',
        'hustlers-car-trunk-key', 'magtac-key', 'soviet-cave-safe-key',
        'jrotc-camp-basement-key', 'soviet-mansion-comms-key', 'huron-general-store-key',
        'bountyfields-key', 'militia-commander-quarters-key', 'militia-commander-safe-key',
        'trinity-laboratory-keycard', 'lockpick', 'handcuff-key'
    ];

    assert.equal(context.window.AR2Keys.count(), expectedIds.length);
    assert.deepEqual(Array.from(keys, entry => entry.id), expectedIds);
    for (const entry of keys) {
        assert.ok(entry.room, `missing locked target for ${entry.id}`);
        assert.ok(entry.spawn.length, `missing spawn information for ${entry.id}`);
        assert.ok(entry.loot.length, `missing loot information for ${entry.id}`);
        assert.ok(entry.sources.length, `missing source attribution for ${entry.id}`);
        if (entry.image) {
            assert.match(entry.image.url, /^https:\/\/static\.wikia\.nocookie\.net\//);
            assert.match(entry.image.source, /^https:\/\/roblox-apocalypse-rising\.fandom\.com\/wiki\/File:/);
        }
    }
    assert.ok(keys.some(entry => entry.image), 'expected wiki key images');
});

test('Kin map includes reported hidden locations and source-corrected landmarks', () => {
    const html = read('index.html');
    const kinMatch = html.match(/const KF_EXTRA_POINTS = (\[[\s\S]*?\]);/);
    assert.ok(kinMatch, 'Kin hidden locations must be defined');
    const kinPoints = vm.runInNewContext(kinMatch[1]);
    const kinById = new Map(kinPoints.map(point => [point.uid, point]));

    for (const id of ['kf-kin-bunker', 'kf-kin-rooftops', 'kf-kin-armory-backroom', 'kf-kin-central-tower']) {
        assert.ok(kinById.has(id), `missing Kin map point: ${id}`);
        assert.equal(kinById.get(id).world, 'kf');
        assert.equal(kinById.get(id).approx, true);
    }
        assert.match(html, /Commissariat de Kin North \(C4\)/);
        assert.match(html, /crypte est.*pas confirmés pour la carte Reimagined/);
        assert.match(html, /spawn de Trinity Laboratory Access Keycard sur le comptoir/);

    const bunker = kinById.get('kf-kin-bunker');
    const gridColumn = 'ABCDEF'[Math.floor(bunker.x / (1045 / 6))];
    const gridRow = Math.floor(bunker.y / (1045 / 6)) + 1;
    assert.equal(`${gridColumn}${gridRow}`, 'C4');

    const mapDataMatch = html.match(/const MAP_DATA = (\{[^\r\n]+\});/);
    assert.ok(mapDataMatch, 'base map data must be present');
    const obsidianMatches = JSON.parse(mapDataMatch[1]).locations.filter(point => point.uid === 'l41');
    assert.equal(obsidianMatches.length, 1, 'Obsidian Room should not be duplicated');
    assert.match(html, /const OBSIDIAN_ROOM_DESC = .*Pink Laser.*M1911 F\/A/);
    assert.match(html, /MAP_DATA\.locations\.find\(l => l\.uid === 'l41'\)\.desc = OBSIDIAN_ROOM_DESC/);

    const runsMatch = html.match(/const KF_RUNS = (\[[\s\S]*?\]);/);
    assert.ok(runsMatch, 'Kin Loot Run presets must be defined');
    const routes = vm.runInNewContext(runsMatch[1]);
    assert.ok(routes.some(route => route.id === 'kf-run-west-food' && route.steps.join(',') === 'kf-kin,kf-pitts,kf-yale'));
    assert.ok(routes.some(route => route.id === 'kf-run-kin-hidden' && route.steps.includes('kf-kin-bunker')));
    assert.match(html, /à vérifier, pas des spawns garantis/);
});

test('tactical maps expose persistent category controls and clearly marked Kin reports', () => {
    const html = read('index.html');
    const reportedMatch = html.match(/const KF_REPORTED_EVENTS = (\[[\s\S]*?\]);/);
    assert.ok(reportedMatch, 'Kin-reported event sectors must be defined');
    const reportedEvents = vm.runInNewContext(reportedMatch[1]);
    const reportedIds = new Set(reportedEvents.map(point => point.uid));

    for (const id of ['kf-event-bank-truck', 'kf-event-fbi', 'kf-event-blockades', 'kf-event-collision', 'kf-event-prison-bus']) {
        assert.ok(reportedIds.has(id), `missing reported Kin event: ${id}`);
    }
    for (const point of reportedEvents) {
        assert.equal(point.world, 'kf');
        assert.equal(point.kind, 'event');
        assert.equal(point.cat, 'aleatoire');
        assert.equal(point.approx, true);
        assert.equal(point.status, 'reported-unverified');
        assert.match(point.note, /à vérifier|pas confirmés/);
    }
    for (const id of ['kf-hostile-police', 'kf-hostile-trinity', 'kf-hostile-refugee', 'kf-hostile-outpost']) {
        assert.ok(html.includes(`kinHostilePoint('${id}'`), `missing Kin hostile-area marker: ${id}`);
    }

    assert.match(html, /const MAP_FILTERS_KEY = 'ar2_map_filters_v1'/);
    assert.match(html, /data-map-filter-all="show"/);
    assert.match(html, /data-map-filter-all="hide"/);
    assert.match(html, /Object\.entries\(MAP_CATS\)\.map/);
    assert.match(html, /data-map-quick-family/);
    assert.match(html, /mapFilters\.poi/);
});

test('embedded Windows index contains the same placed explosives', () => {
    const index = JSON.parse(read('crosshair-app/src/ar2-index.json'));
    const embedded = index.items.filter(item => item.type === 'explosive');
    const names = embedded.map(item => item.name);
    assert.ok(names.includes('C4'));
    assert.ok(names.includes('M18A1 Claymore'));
    for (const name of ['M67 Frag Grenade', 'RGD-5 Frag Grenade', 'Mk 2 Frag Grenade', 'F1 Frag Grenade']) {
        assert.ok(names.includes(name), `missing embedded grenade: ${name}`);
    }
    assert.equal(embedded.length, 13);
    assert.equal(new Set(embedded.map(item => item.id)).size, embedded.length);
});

test('site scripts and PWA assets referenced by the page exist', () => {
    const html = read('index.html');
    const scriptUrls = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(match => match[1]);
    for (const url of scriptUrls) {
        if (/^https?:\/\//i.test(url)) continue;
        const cleanUrl = url.split('?')[0];
        assert.ok(fs.existsSync(path.join(root, cleanUrl)), `Missing local script: ${url}`);
    }

    assert.ok(html.indexOf('<script src="site-data.js"></script>') < html.indexOf('const ALL_ITEMS'));
    assert.match(html, /href="manifest\.webmanifest"/);
    assert.match(html, /id="main-content"/);
    assert.match(html, /href="#main-content"/);

    const manifest = JSON.parse(read('manifest.webmanifest'));
    assert.equal(manifest.scope, './');
    assert.equal(manifest.start_url, './');
    for (const icon of manifest.icons) {
        assert.ok(fs.existsSync(path.join(root, icon.src)), `Missing PWA icon: ${icon.src}`);
    }
});

test('data snapshot metadata is dated, sourced, and explicit about estimates', () => {
    const meta = JSON.parse(read('data-version.json'));
    assert.equal(meta.schemaVersion, 1);
    assert.match(meta.revision, /^\d{4}\.\d{2}\.\d{2}$/);
    assert.match(meta.snapshotDate, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(meta.sources.length > 0);
    assert.ok(meta.sources.every(source => /^https:\/\//.test(source.url)));
    assert.match(meta.notice, /snapshot|estim/i);
});

test('service worker precache URLs resolve to existing site assets', () => {
    const worker = read('service-worker.js');
    const urls = [...worker.matchAll(/'(\.\/[^']+)'/g)].map(match => match[1]);
    assert.ok(urls.length > 0);
    for (const url of urls) {
        assert.ok(fs.existsSync(path.join(root, url.slice(2))), `Missing precached asset: ${url}`);
    }
});
