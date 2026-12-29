const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { once } = require('node:events');
const stores = require('../src/routes/storeRoute').default;
const { store_data } = require('../../data/grocery');

test('nearest 200 are selected across all matches, with independent requests', async t => {
  const app = express();
  app.use('/api/stores', stores);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/api/stores';
  const chicago = store_data.filter(s => s.city?.toLowerCase() === 'chicago');
  const target = chicago[900];
  const params = new URLSearchParams({
    city: 'Chicago', latitude: String(target.latitude), longitude: String(target.longitude)
  });

  const ranked = await (await fetch(url + '?' + params)).json();
  assert.equal(ranked.length, 200);
  assert.equal(ranked[0].distance_km, 0);
  assert.ok(ranked.some(s => s.store_id === target.store_id && s.distance_km === 0));
  assert.ok(ranked.every((s, i) => s.city.toLowerCase() === 'chicago' &&
    (!i || s.distance_km >= ranked[i - 1].distance_km)));

  params.set('zip_code', target.zip_code);
  const zip = await (await fetch(url + '?' + params)).json();
  assert.ok(zip.length > 0 && zip.every(s => s.zip_code === target.zip_code));
  const ordinary = await (await fetch(url + '?city=Chicago')).json();
  assert.deepEqual(ordinary, chicago.slice(0, 200));
  assert.equal((await fetch(url + '?latitude=0')).status, 400);
  assert.equal((await fetch(url + '?latitude=0&longitude=181')).status, 400);
});
