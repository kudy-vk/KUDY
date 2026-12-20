// Issue #248 — the illustrated map of «Пра горад» (docs/design/production/
// about-map*.mjs). The picture is tied to the ground by anchors; the zones
// from the owner's list, the stops and the airport are pressable. These
// checks fail when the bend leaves an anchor off its drawn place, a zone or a
// stop falls outside the picture, a place to stay drifts away from the
// trains, or a press stops picking what is under the finger.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('runtime map image matches the approved artwork', () => {
  assert.ok(readFileSync(new URL('../assets/about-map.webp', import.meta.url)).equals(readFileSync(new URL('../docs/design/production/about-map.webp', import.meta.url))));
});

import { ANCHORS, LINES, MAP_IMAGE, STATIONS, ZONES } from '../docs/design/production/about-map-data.mjs';
import { SHAPES, anchorMisses, inside, nearestStop, pickAt } from '../docs/design/production/about-map-geo.mjs';
import { PLACE_WAYS, hasText } from '../docs/design/production/about-content.mjs';
import { ABOUT_CITY_ZONE_WAYS as APP_ZONE_WAYS } from '../components/about-city-zone-ways.ts';

const ALL = { visit: true, stay: true, rail: true, plan: true };
const zone = (id) => SHAPES.zones.find((item) => item.id === id);
const stop = (id) => SHAPES.stations.find((item) => item.id === id);

test('the zones of the owner\'s list are all there, with their kinds', () => {
  assert.deepEqual(ZONES.filter((item) => item.kind === 'visit').map((item) => item.id),
    ['glowne', 'stare', 'przedmiescie', 'dolne', 'westerplatte', 'park-oliwa', 'sopot', 'gdynia', 'brzezno', 'politechnika']);
  assert.deepEqual(ZONES.filter((item) => item.kind === 'stay').map((item) => item.id),
    ['centrum', 'nowe-ogrody', 'dlugie-ogrody', 'kartuska', 'siedlce', 'powstancow', 'chelm', 'orunia-gorna', 'wrzeszcz', 'przymorze', 'sopot-west', 'wzgorze']);
  for (const item of ZONES) assert.ok(item.outline.length >= 5, `${item.id} has a free shape, not a box`);
});

test('lines and anchors name existing stops', () => {
  const ids = new Set(STATIONS.map((station) => station.id));
  for (const line of LINES) for (const id of line.stops) assert.ok(ids.has(id), `${line.id}: unknown stop ${id}`);
  for (const anchor of ANCHORS) {
    assert.ok(anchor.at || anchor.ref === 'airport' || ids.has(anchor.ref), `anchor without a place: ${anchor.ref ?? anchor.what}`);
  }
});

test('the bend puts every anchor on the place the picture drew it', () => {
  for (const { ref, miss } of anchorMisses()) assert.ok(miss < 1, `${ref} misses by ${miss.toFixed(1)} px`);
});

test('every zone and stop lies on the picture', () => {
  const on = ([x, y]) => x >= 0 && y >= 0 && x <= MAP_IMAGE.width && y <= MAP_IMAGE.height;
  for (const item of SHAPES.zones) assert.ok(item.px.every(on), `${item.id} leaves the picture`);
  for (const item of SHAPES.stations) assert.ok(on(item.px), `${item.id} is off the picture`);
});

// The owner's rule: a place to stay near SKM keeps within about 1 km of it.
// The map has no Gdańsk Politechnika stop, so the Wrzeszcz edge next to it
// measures to Wrzeszcz: hence 1.3 km.
test('places to stay by the trains keep close to a stop', () => {
  for (const id of ['centrum', 'nowe-ogrody', 'wrzeszcz', 'przymorze', 'sopot-west', 'wzgorze']) {
    const far = Math.max(...zone(id).ring.map((point) => nearestStop(point).distance));
    assert.ok(far < 1300, `${id}: an edge is ${Math.round(far)} m from the nearest stop`);
  }
});

test('a press picks the stop, the zone under the finger, or nothing', () => {
  assert.deepEqual(pickAt(stop('sopot').px, 1, ALL), { kind: 'station', id: 'sopot' });
  assert.deepEqual(pickAt(SHAPES.airport.px, 1, ALL), { kind: 'airport', id: 'airport' });
  // Zoomed in, a press away from the stops falls on the zone itself.
  const sopot = zone('sopot');
  assert.ok(inside(sopot.centre, sopot.px));
  assert.deepEqual(pickAt(sopot.centre, 3, ALL), { kind: 'zone', id: 'sopot' });
  assert.equal(pickAt([60, 60], 3, ALL), null, 'open country picks nothing');
});

test('a hidden layer cannot be picked', () => {
  assert.equal(pickAt(zone('sopot').centre, 3, { ...ALL, visit: false }), null);
  assert.equal(pickAt(stop('kowale').px, 1, { ...ALL, plan: false }), null);
});

test('pressing again where zones overlap steps to the next zone', () => {
  // Główne Miasto is a place to visit and part of a place to stay.
  const point = zone('glowne').centre;
  const first = pickAt(point, 3, ALL);
  assert.deepEqual(first, { kind: 'zone', id: 'glowne' }, 'the place to visit comes first');
  const second = pickAt(point, 3, ALL, first);
  assert.deepEqual(second, { kind: 'zone', id: 'centrum' });
  assert.deepEqual(pickAt(point, 3, ALL, second), first, 'and round again');
});

test('the card finds the nearest running stop', () => {
  const near = nearestStop(zone('stare').ground);
  assert.equal(near.station.id, 'glowny');
  assert.ok(near.distance > 300 && near.distance < 1000, `${near.distance} m`);
  assert.ok(!near.station.planned);
});

test('every text the map shows exists in the guide dictionary', () => {
  for (const item of ZONES) {
    assert.ok(hasText(item.text), item.text);
    if (item.ways) assert.ok(PLACE_WAYS[item.ways], `ways of ${item.id}`);
  }
  for (const [, ways] of Object.entries(PLACE_WAYS)) for (const [, key] of ways) assert.ok(hasText(key), key);
  for (const key of ['layer.visit', 'layer.stay', 'layer.rail', 'layer.plan', 'stop.skm', 'stop.pkm', 'stop.plan', 'stop.plan.from',
    'stop.change', 'zone.stop', 'map.hint', 'air.map', 'air.map.go']) assert.ok(hasText(key), key);
});

// On the whole map a station sign can stand inside or beside a small zone;
// the zone must still be pressable somewhere (voka: station-occludes-zone-taps).
// Fit scales of the narrowest and the common screen: 286 and 356 px wide.
test('every zone can be picked on the whole map', () => {
  for (const width of [286, 356]) {
    const scale = width / MAP_IMAGE.width;
    for (const item of SHAPES.zones) {
      const xs = item.px.map(([x]) => x), ys = item.px.map(([, y]) => y);
      let picked = false;
      for (let x = Math.min(...xs); x <= Math.max(...xs) && !picked; x += 1) {
        for (let y = Math.min(...ys); y <= Math.max(...ys) && !picked; y += 1) {
          if (!inside([x, y], item.px)) continue;
          // Overlapping zones take turns: up to three presses on one point.
          let current = null;
          for (let press = 0; press < 3; press += 1) {
            current = pickAt([x, y], scale, ALL, current);
            if (current?.kind !== 'zone') break;
            if (current.id === item.id) { picked = true; break; }
          }
        }
      }
      assert.ok(picked, `${item.id}: no point of it picks it at ${width} px`);
    }
  }
});

// --- the app version (issue #303) ---
//
// The app reuses these same modules (components/about-city-map.tsx imports
// about-map-data/about-map-geo/kit-geo without copying, the menu-map rule),
// so the checks above are the app map's own geometry checks. What the app
// adds is its own word source: the generated ui-messages catalogue replaces
// the mockup dictionary. These checks fail when the app dictionary loses a
// word the map shows, in either shipped language.
import { ABOUT_CITY_STRINGS } from '../components/about-city-strings.generated.ts';

const resolve = (strings, key) => {
  let node = strings;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = node[part];
  }
  return node;
};

test('the app dictionary carries every word the map shows, in be and en', () => {
  const mapKeys = ['map.label', 'map.role', 'map.zoomIn', 'map.zoomOut', 'map.fit', 'map.google',
    'map.layers', 'map.hint', 'map.list', 'layer.visit', 'layer.stay', 'layer.rail', 'layer.plan',
    'stop.tag', 'stop.planned', 'stop.skm', 'stop.pkm', 'stop.change', 'stop.plan', 'stop.planFrom',
    'air.map', 'air.mapGo'];
  for (const locale of ['be', 'en']) {
    const strings = ABOUT_CITY_STRINGS[locale];
    for (const key of [...mapKeys, ...ZONES.map((zone) => zone.text)]) {
      const word = resolve(strings, key);
      assert.ok(typeof word === 'string' && word.length > 0, `${locale}: ${key} is missing`);
    }
    for (const zone of ZONES) {
      const ways = zone.ways ? APP_ZONE_WAYS[zone.ways] : null;
      if (zone.ways) assert.ok(ways, `${locale}: the ways of ${zone.id} are missing`);
    }
    // The two templates are functions: the zone's nearest-stop line and the
    // zone-list count line.
    assert.equal(typeof resolve(strings, 'zone.stop'), 'function');
    assert.equal(typeof resolve(strings, 'map.listMeta'), 'function');
  }
});

test('the map shows 22 zones: 10 to visit, 12 to stay (the owner list, M12)', () => {
  assert.equal(ZONES.length, 22);
  assert.equal(ZONES.filter((zone) => zone.kind === 'visit').length, 10);
  assert.equal(ZONES.filter((zone) => zone.kind === 'stay').length, 12);
  assert.deepEqual(Object.keys(APP_ZONE_WAYS), ['glowne', 'oliwa', 'wrzeszcz', 'brzezno', 'westerplatte']);
});

