const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { filterItems, sanitizeOwned } = require('../collection.js');

const root = path.resolve(__dirname, '..');

test('collection search matches accents, names, and categories', () => {
    const items = [
        { id: 'key:bank', name: 'Bank Deposit Box Key', category: 'Clefs', search: 'coffre' },
        { id: 'cosmetic:hat', name: 'Pilot Hat', category: 'Cosmétiques', search: 'chapeau' }
    ];

    assert.deepEqual(filterItems(items, 'clef', 'all').map(item => item.id), ['key:bank']);
    assert.deepEqual(filterItems(items, 'chapeau', 'Cosmétiques').map(item => item.id), ['cosmetic:hat']);
    assert.deepEqual(filterItems(items, 'hat', 'Clefs'), []);
});

test('collection persistence ignores unknown and malformed IDs', () => {
    const owned = sanitizeOwned(['item:m4a1', 'key:nas', 42, 'removed-item'], ['item:m4a1', 'key:nas']);
    assert.deepEqual([...owned].sort(), ['item:m4a1', 'key:nas']);
    assert.equal(sanitizeOwned(null, ['item:m4a1']).size, 0);
});

test('collection UI script is loaded and precached for offline preview', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
    assert.match(html, /<script src="collection\.js"><\/script>/);
    assert.match(worker, /'\.\/collection\.js'/);
});
