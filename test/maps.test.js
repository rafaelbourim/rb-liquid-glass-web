import assert from 'node:assert/strict';
import test from 'node:test';

import { makeMaps } from '../src/glass.js';

const channel = (map, x, y, rgba) => map.displacement[4 * (y * map.width + x) + rgba];
const alpha = (map, x, y) => map.mask[4 * (y * map.width + x) + 3];

test('limits the resolution without changing the aspect ratio', () => {
  const map = makeMaps(1000, 500, 30, 18);
  assert.deepEqual([map.width, map.height], [480, 240]);
  assert.equal(map.mask.length, 480 * 240 * 4);
  assert.equal(map.displacement.length, map.mask.length);
});

test('leaves the center neutral and displaces pixels in the rim', () => {
  const map = makeMaps(100, 60, 15, 12);
  assert.equal(alpha(map, 50, 30), 0);
  assert.equal(channel(map, 50, 30, 0), 128);
  assert.ok(alpha(map, 3, 30) > 0);
  assert.notEqual(channel(map, 3, 30, 0), 128);
});

test('clamps large radii and excludes the outside corners', () => {
  const map = makeMaps(100, 60, 90, 10);
  assert.deepEqual(map, makeMaps(100, 60, 30, 10));
  for (const [x, y] of [[0, 0], [99, 0], [0, 59], [99, 59]]) {
    assert.equal(alpha(map, x, y), 0);
  }
});

test('reflects inward on opposite edges without tangential displacement', () => {
  const map = makeMaps(100, 60, 20, 14);
  assert.ok(channel(map, 4, 30, 0) > 128);
  assert.ok(channel(map, 95, 30, 0) < 128);
  assert.equal(channel(map, 4, 30, 0) + channel(map, 95, 30, 0), 256);
  assert.equal(channel(map, 4, 30, 1), 128);
  assert.equal(channel(map, 95, 30, 1), 128);
});

test('rejects invalid dimensions and options', () => {
  for (const args of [[0, 10, 1, 1], [10, 10, 1, 0], [10, 10, -1, 1], [10, 10, 1, 1, 1], [NaN, 10, 1, 1]]) {
    assert.throws(() => makeMaps(...args), RangeError);
  }
});
