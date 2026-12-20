import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { compact, KEYS } from '../scripts/build-cameras.mjs';

test('compact keeps the tags the app needs and shares repeated values', () => {
  const data = compact({ elements: [
    { type: 'node', id: 1, lat: 39.1234567, lon: -104.5, tags: { 'surveillance:type': 'ALPR', manufacturer: 'Flock Safety', direction: '90', note: 'x' } },
    { type: 'way', id: 2, center: { lat: 39.2, lon: -104.6 }, tags: { manufacturer: 'Flock Safety', operator: 'City' } },
    { type: 'node', id: 1, lat: 39.1234567, lon: -104.5, tags: {} },          // duplicate
    { type: 'node', id: 3, lat: 40, lon: -105 },                               // no tags
  ] }, 'T');
  assert.equal(data.count, 2);
  assert.deepEqual(data.keys, KEYS);
  assert.deepEqual(data.strings, ['90', 'Flock Safety', 'City']);
  assert.deepEqual(data.rows[0], ['n1', 39.123457, -104.5, 1, 0, 2]);
  assert.deepEqual(data.rows[1], ['w2', 39.2, -104.6, 0, 0, 2, 0, 0, 0, 3]);
});

import { readHeader } from '../scripts/map-info.mjs';
test('reads bounds and zooms from a PMTiles header', () => {
  const b = Buffer.alloc(127);
  b.write('PMTiles'); b[7] = 3; b[100] = 0; b[101] = 14;
  [-1094000000, 369000000, -1020000000, 410000000].forEach((v, i) => b.writeInt32LE(v, 102 + i * 4));
  assert.deepEqual(readHeader(b), { minzoom: 0, maxzoom: 14, bounds: [-109.4, 36.9, -102, 41] });
});
