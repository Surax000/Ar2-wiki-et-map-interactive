const test = require('node:test');
const assert = require('node:assert/strict');
const filters = require('../src/tmap-filters.js');

const points = [
    { id: 'town', world: 'halsey', kind: 'loc', cat: 'ville', name: 'Ashland' },
    { id: 'infected', world: 'halsey', kind: 'infected', cat: 'infecte' },
    { id: 'season', world: 'halsey', kind: 'season', cat: 'saison' },
    { id: 'vehicle', world: 'halsey', kind: 'veh', cat: 'vehicule' },
    { id: 'cache', world: 'kf', kind: 'loc', cat: 'cache', hidden: true },
    { id: 'police-event', world: 'kf', kind: 'event', cat: 'aleatoire', family: 'police' },
    { id: 'military-event', world: 'kf', kind: 'event', cat: 'aleatoire', family: 'militaire' },
    { id: 'custom', world: 'kf', kind: 'custom', cat: 'perso' },
    { id: 'building-icon', world: 'kf', kind: 'bld', cat: 'poi', name: 'Clinique de Vernal', alias: ['soins'] }
];

test('default tactical filters include special infected, events, seasonal and vehicle points on both maps', () => {
    const settings = filters.defaults();
    assert.deepEqual(filters.forWorld(points, 'halsey', settings).map(point => point.id), ['town', 'infected', 'season', 'vehicle']);
    assert.deepEqual(filters.forWorld(points, 'kf', settings).map(point => point.id), ['cache', 'police-event', 'military-event', 'custom', 'building-icon']);
});

test('category and event-family toggles filter only the matching points', () => {
    const settings = filters.merge(filters.defaults(), {
        categories: { infecte: false, vehicule: false },
        families: { police: false }
    });
    assert.deepEqual(filters.forWorld(points, 'halsey', settings).map(point => point.id), ['town', 'season']);
    assert.deepEqual(filters.forWorld(points, 'kf', settings).map(point => point.id), ['cache', 'military-event', 'custom', 'building-icon']);
});

test('partial filter updates preserve other saved category and family choices', () => {
    const first = filters.merge(filters.defaults(), { categories: { infecte: false }, families: { civil: false } });
    const next = filters.merge(first, { categories: { poi: false } });
    assert.equal(next.categories.infecte, false);
    assert.equal(next.categories.poi, false);
    assert.equal(next.categories.ville, true);
    assert.equal(next.families.civil, false);
    assert.equal(next.families.police, true);
});

test('legacy event toggle does not disable new event-family filters', () => {
    const settings = filters.merge({ events: false });
    assert.equal(settings.families.militaire, true);
    assert.equal(settings.events, undefined);
});

test('hidden and custom points keep separate controls from the category filters', () => {
    const settings = filters.merge(filters.defaults(), { hidden: false, custom: false });
    assert.equal(filters.visible(points.find(point => point.id === 'cache'), settings), false);
    assert.equal(filters.visible(points.find(point => point.id === 'custom'), settings), false);
    assert.equal(filters.visible(points.find(point => point.id === 'building-icon'), settings), true);
    assert.equal(settings.bld, true);
    assert.equal(filters.visible(points.find(point => point.id === 'building-icon'), filters.merge(settings, { bld: false })), false);
});

test('favorites and visited marks filter points and survive partial updates', () => {
    const first = filters.merge(filters.defaults(), {
        marks: { town: { favorite: true, visited: true }, infected: { favorite: true } }
    });
    const next = filters.merge(first, { marks: { town: { favorite: false } }, favoritesOnly: true });
    assert.deepEqual(next.marks.town, { favorite: false, visited: true });
    assert.deepEqual(filters.forWorld(points, 'halsey', next).map(point => point.id), ['infected']);
    const hideVisited = filters.merge(next, { favoritesOnly: false, hideVisited: true });
    assert.deepEqual(filters.forWorld(points, 'halsey', hideVisited).map(point => point.id), ['infected', 'season', 'vehicle']);
});

test('location search ignores accents, searches aliases and stays scoped to the selected map', () => {
    assert.deepEqual(filters.search(points, 'kf', 'clinique', filters.defaults()).map(point => point.id), ['building-icon']);
    assert.deepEqual(filters.search([{ ...points[0], name: 'Supérette' }], 'halsey', 'superette', filters.defaults()).map(point => point.id), ['town']);
    assert.deepEqual(filters.search(points, 'kf', 'soins', filters.defaults()).map(point => point.id), ['building-icon']);
    assert.deepEqual(filters.search(points, 'halsey', 'ashland', filters.defaults()).map(point => point.id), ['town']);
    assert.deepEqual(filters.search(points, 'kf', 'a', filters.defaults()), []);
});
