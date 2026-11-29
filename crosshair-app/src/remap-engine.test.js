'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeMappings } = require('./remap-engine.js');
const profiles = require('./profile-manager.js');

test('normalise les quatre familles de remappage', () => {
    const mappings = normalizeMappings([
        { id: 'kk', source: { type: 'key', code: 65 }, target: { type: 'key', code: 66 } },
        { id: 'mk', source: { type: 'mouse', code: 1 }, target: { type: 'key', code: 67 } },
        { id: 'km', source: { type: 'key', code: 68 }, target: { type: 'mouse', code: 2 } },
        { id: 'mm', source: { type: 'mouse', code: 3 }, target: { type: 'mouse', code: 4 } }
    ]);
    assert.deepEqual(mappings.map(x => x.id), ['kk', 'mk', 'km', 'mm']);
});

test('rejette les codes invalides, doublons de source et identités', () => {
    const mappings = normalizeMappings([
        { source: { type: 'key', code: 65 }, target: { type: 'key', code: 66 } },
        { source: { type: 'key', code: 65 }, target: { type: 'key', code: 67 } },
        { source: { type: 'mouse', code: 6 }, target: { type: 'key', code: 67 } },
        { source: { type: 'key', code: 70 }, target: { type: 'key', code: 70 } },
        { source: { type: 'mouse', code: 2 }, target: { type: 'mouse', code: 1 } }
    ]);
    assert.equal(mappings.length, 2);
    assert.deepEqual(mappings.map(x => x.source.code), [65, 2]);
});

test('limite les associations à 128 et ignore les entrées mal formées', () => {
    const source = Array.from({ length: 140 }, (_, i) => ({
        id: String(i), source: { type: 'key', code: (i % 200) + 1 },
        target: { type: 'key', code: ((i + 1) % 200) + 1 }
    }));
    const result = normalizeMappings(source);
    assert.ok(result.length <= 128);
    assert.ok(normalizeMappings(null).length === 0);
});

test('les profils conservent les associations et les exports', () => {
    const settings = {
        remapEnabled: true,
        remapMappings: [{ id: 'save-me', source: { type: 'mouse', code: 1 }, target: { type: 'key', code: 65 } }]
    };
    const copied = profiles.cloneSettings(settings);
    copied.remapMappings[0].target.code = 66;
    assert.equal(settings.remapMappings[0].target.code, 65);
    const exported = profiles.exportProfiles([{ id: 'p1', name: 'Profil test', settings }]);
    assert.deepEqual(exported[0].settings.remapMappings, settings.remapMappings);
    const imported = profiles.importProfiles(exported, [], { idFactory: () => 'p2' });
    assert.deepEqual(imported.profiles[0].settings.remapMappings, settings.remapMappings);
});

test('accepte les touches Windows étendues : pavé numérique, F13–F24, modificateurs, OEM et multimédia', () => {
    const codes = [96, 105, 106, 107, 108, 109, 110, 111, 135, 144, 145, 160, 161, 162, 163, 164, 165, 166, 173, 179, 186, 192, 219, 223, 225, 226, 229, 254];
    const mappings = normalizeMappings(codes.map(code => ({
        source: { type: 'key', code },
        target: { type: 'key', code: 65 }
    })));
    assert.deepEqual(mappings.map(item => item.source.code), codes);
});
