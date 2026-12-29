'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseOrigin, rankStores } = require('./distance');

test('blank origin preserves the old order and response shape', () => {
  const stores = [{ latitude: 45, longitude: -85 }, { latitude: 0, longitude: 0 }];
  assert.equal(parseOrigin(' ', null), null);
  assert.equal(rankStores(stores, parseOrigin()), stores);
  assert.deepEqual(parseOrigin(0, '0.000000'), { latitude: 0, longitude: 0 });
});

test('partial, nonnumeric, repeated and out-of-range inputs are rejected', () => {
  for (const pair of [[0, ''], [null, 1], [90.1, 0], [0, -181], ['NaN', '3'],
    [Infinity, 12], ['1x', 0], [true, 0], [['10'], '20'], ['0x10', 0]]) {
    assert.throws(() => parseOrigin(...pair), RangeError);
  }
  assert.deepEqual(parseOrigin('-90', '180'), { latitude: -90, longitude: 180 });
});

test('distance handles DECIMAL strings, the date line, and antipodes', () => {
  const [here, across, opposite] = rankStores([
    { latitude: 0, longitude: -0.5 },
    { latitude: '0.00', longitude: '-179.5' },
    { latitude: 0, longitude: 179.5 }
  ], parseOrigin(0, 179.5));
  assert.equal(here.distance_km, 0);
  assert.ok(Math.abs(across.distance_km - 111.19508) < 0.0001);
  assert.ok(Math.abs(opposite.distance_km - 20015.1144) < 0.001);
});

test('sorts before rounding, retains ties, places unknown stores last and never mutates rows', () => {
  const stores = Object.freeze([
    { id: 0, longitude: 0, latitude: '' },
    { id: 1, longitude: 0.010002, latitude: 0 },
    { id: 2, longitude: 0.010001, latitude: 0, matching_product_count: 6 },
    { id: 3, longitude: 0.010001, latitude: 0 },
    { id: 4, longitude: 999, latitude: 0 },
    { id: 5, latitude: 0 }
  ].map(Object.freeze));
  const result = rankStores(stores, parseOrigin(0, 0));
  assert.deepEqual(result.map(s => s.id), [2, 3, 1, 0, 4, 5]);
  assert.ok(result.slice(3).every(s => s.distance_km === null));
  assert.equal(result[0].matching_product_count, 6);
  assert.equal(stores[2].distance_km, undefined);
  assert.deepEqual(rankStores([], parseOrigin(0, 0)), []);
});
