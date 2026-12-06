import test from 'node:test';
import assert from 'node:assert/strict';
import { GET as catalog } from '../src/app/api/catalog/route.js';

const origin = 'http://localhost:3000';
const json = value => Response.json(value);

test('falls back to Aptoide when Izzy is unavailable and caches the failure briefly', async t => {
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  let izzyFetches = 0;
  let aptoideFetches = 0;
  let failAptoide = false;
  let now = originalNow();
  Date.now = () => now;
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === 'apt.izzysoft.de') {
      izzyFetches += 1;
      throw new Error('Connect timeout');
    }
    assert.equal(url.hostname, 'ws75.aptoide.com');
    aptoideFetches += 1;
    if (failAptoide) throw new Error('Aptoide offline');
    const keyword = decodeURIComponent(url.pathname.match(/query=([^/]+)/)?.[1] || 'game');
    return json({ datalist: { list: [{ package: `org.example.${keyword.replaceAll(' ', '')}`, name: `${keyword} app` }] } });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
  });

  const request = category => catalog(new Request(`${origin}/api/catalog?category=${encodeURIComponent(category)}`));
  for (const category of ['Juegos', 'Entretenimiento', 'Productividad', 'Fotografía', 'Herramientas', 'Estilo de vida']) {
    const response = await request(category);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.ok(body.items.length > 0);
    assert.ok(body.items.every(item => item.category === category));
  }
  let response = await request('Juegos');
  assert.equal(response.status, 200);
  assert.equal(izzyFetches, 1, 'the failed index refresh is cached for 60 seconds');

  now += 60_001;
  failAptoide = true;
  response = await request('Juegos');
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: 'Catálogo Aptoide no disponible' });
  assert.equal(izzyFetches, 2);
  const aptoideCallsAfterFailure = aptoideFetches;
  response = await request('Juegos');
  assert.equal(response.status, 502);
  assert.equal(izzyFetches, 2, 'subsequent shelves reuse the failure cache');
  assert.equal(aptoideFetches, aptoideCallsAfterFailure + 2, 'fallback still tries both Aptoide keywords');
});
