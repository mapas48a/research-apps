import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as setup } from '../src/app/api/admin/setup/route.js';
import { GET as catalog } from '../src/app/api/catalog/route.js';
import { mapCategory } from '../src/lib/catalog-categories.js';

const origin = 'http://localhost:3000';
const token = 'provider-test-bootstrap-token-123456';
const json = value => Response.json(value);
const search = (source, q = 'example') => catalog(new Request(`${origin}/api/catalog?source=${source}&q=${encodeURIComponent(q)}`));

test('integración de proveedores con respuestas simuladas', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'providers-test-'));
  const keys = ['BACKEND_DATA_FILE', 'BACKEND_ENCRYPTION_KEY', 'ADMIN_SETUP_TOKEN', 'APP_ORIGIN', 'BACKEND_DEMO', 'APKCUBE_API_KEY'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  const originalDateNow = Date.now;
  Object.assign(process.env, { BACKEND_DATA_FILE: path.join(dir, 'state.enc'), BACKEND_ENCRYPTION_KEY: 'ab'.repeat(32), ADMIN_SETUP_TOKEN: token, APP_ORIGIN: origin, BACKEND_DEMO: 'false', APKCUBE_API_KEY: 'akc_test-key' });
  t.after(async () => {
    globalThis.fetch = originalFetch;
    Date.now = originalDateNow;
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    await rm(dir, { recursive: true, force: true });
  });
  const configured = await setup(new Request(`${origin}/api/admin/setup`, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ setupToken: token, username: 'admin', password: 'provider-test-password' }) }));
  assert.equal(configured.status, 200);

  await t.test('F-Droid filtra resultados y verifica identidad y versión recomendada', async () => {
    globalThis.fetch = async input => {
      const url = new URL(input);
      if (url.hostname === 'search.f-droid.org') {
        assert.equal(url.searchParams.get('q'), 'example');
        return json({ apps: [
          { name: 'Good', summary: 'Descripción', url: 'https://f-droid.org/en/packages/org.example.good/' },
          { name: 'Mismatch', url: 'https://f-droid.org/en/packages/org.example.bad/' },
          { name: 'Missing version', url: 'https://f-droid.org/en/packages/org.example.missing/' },
          { name: 'Untrusted', url: 'https://evil.example/en/packages/org.example.evil/' },
        ] });
      }
      assert.equal(url.hostname, 'f-droid.org');
      if (url.pathname.endsWith('org.example.good')) return json({ packageName: 'org.example.good', suggestedVersionCode: 42, packages: [{ versionCode: 42 }] });
      if (url.pathname.endsWith('org.example.bad')) return json({ packageName: 'org.example.other', suggestedVersionCode: 7, packages: [{ versionCode: 7 }] });
      if (url.pathname.endsWith('org.example.missing')) return json({ packageName: 'org.example.missing', suggestedVersionCode: 8, packages: [{ versionCode: 7 }] });
      throw new Error(`Petición inesperada: ${url}`);
    };
    const response = await search('fdroid');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { demo: false, source: 'fdroid', items: [
      { id: 'org.example.good', name: 'Good', description: 'Descripción', category: 'Herramientas', downloadUrl: 'https://f-droid.org/repo/org.example.good_42.apk' },
      { id: 'org.example.bad', name: 'Mismatch', description: '', category: 'Herramientas', downloadUrl: null },
      { id: 'org.example.missing', name: 'Missing version', description: '', category: 'Herramientas', downloadUrl: null },
    ] });
  });

  await t.test('mapea categorías y permite destacados por categoría y búsqueda en IzzyOnDroid', async () => {
    assert.equal(mapCategory(['Games', 'Tools']), 'Juegos');
    assert.equal(mapCategory('Photography'), 'Fotografía');
    assert.equal(mapCategory('unknown-native-category'), 'Herramientas');
    let indexFetches = 0;
    globalThis.fetch = async input => {
      indexFetches += 1;
      assert.equal(new URL(input).href, 'https://apt.izzysoft.de/fdroid/repo/index-v1.json');
      return json({
        apps: {
          0: { packageName: 'org.example.photo', authorName: 'Camera Dev', categories: ['Photography'], localized: { 'en-US': { name: 'Fresh Camera', summary: 'Recent camera app', icon: 'icon.png' } } },
          1: { packageName: 'org.example.game', categories: ['Games'], localized: { 'en-US': { name: 'Fresh Game' } } },
        },
        packages: {
          'org.example.photo': [{ added: 200, versionName: '2.1', size: 2097152 }],
          'org.example.game': [{ added: 100, versionName: '1.0', size: 100 }],
        },
      });
    };
    let response = await catalog(new Request(`${origin}/api/catalog?category=Fotografía`));
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).items, [{ id: 'org.example.photo', name: 'Fresh Camera', description: 'Recent camera app', category: 'Fotografía', downloadUrl: null, developer: 'Camera Dev', version: '2.1', size: '2 MB', iconUrl: 'https://apt.izzysoft.de/fdroid/repo/icons/org.example.photo/icon.png' }]);
    response = await catalog(new Request(`${origin}/api/catalog?source=izzy&q=camera&category=Fotografía`));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).items[0].category, 'Fotografía');
    assert.equal(indexFetches, 1, 'reusa el índice en caché');

    const realNow = Date.now;
    let fakeNow = realNow() + 60 * 60 * 1000 + 1;
    Date.now = () => fakeNow;
    globalThis.fetch = async () => { throw new Error('Izzy fuera de línea'); };
    response = await catalog(new Request(`${origin}/api/catalog?category=Fotografía`));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).items[0].id, 'org.example.photo', 'sirve el índice obsoleto si falla el refresh');

    fakeNow += 60_001;
    let concurrentFetches = 0;
    globalThis.fetch = async () => {
      concurrentFetches += 1;
      await new Promise(resolve => setTimeout(resolve, 10));
      return json({ apps: { 0: { packageName: 'org.example.new', categories: ['Photography'], localized: { 'en-US': { name: 'New' } } } }, packages: { 'org.example.new': [{ added: 300, versionName: '3' }] } });
    };
    const [first, second] = await Promise.all([
      catalog(new Request(`${origin}/api/catalog?category=Fotografía`)),
      catalog(new Request(`${origin}/api/catalog?category=Fotografía`)),
    ]);
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(concurrentFetches, 1, 'comparte el refresh concurrente');
    Date.now = realNow;
  });

  await t.test('completa Juegos y Entretenimiento con búsqueda Aptoide por palabras clave', async () => {
    globalThis.fetch = async input => {
      const url = new URL(input);
      if (url.hostname === 'apt.izzysoft.de') return json({ apps: {}, packages: {} });
      assert.equal(url.hostname, 'ws75.aptoide.com');
      const term = decodeURIComponent(url.pathname.match(/query=([^/]+)/)?.[1] || '');
      return json({ datalist: { list: [{ package: `org.example.${term.replaceAll(' ', '')}`, name: `${term} result` }] } });
    };
    for (const category of ['Juegos', 'Entretenimiento']) {
      const response = await catalog(new Request(`${origin}/api/catalog?category=${encodeURIComponent(category)}`));
      assert.equal(response.status, 200);
      const items = (await response.json()).items;
      assert.ok(items.length > 0);
      assert.ok(items.every(item => item.category === category));
    }
  });

  await t.test('valida category y asigna la categoría nativa de Aptoide', async () => {
    globalThis.fetch = async () => json({ datalist: { list: [{ package: 'org.example.app', name: 'App', category: 'Productivity' }] } });
    let response = await catalog(new Request(`${origin}/api/catalog?source=aptoide&q=app&category=Productividad`));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).items[0].category, 'Productividad');
    response = await catalog(new Request(`${origin}/api/catalog?category=unknown`));
    assert.equal(response.status, 400);
  });

  await t.test('Aptoide incluye rating y descargas y rankea por relevancia antes de popularidad', async () => {
    const apps = [
      { package: 'org.example.netflix', name: 'Netflix', stats: { rating: { avg: 4 }, downloads: 20 } },
      { package: 'org.example.natflix', name: 'Nétflix', stats: { rating: { avg: 4.8 }, downloads: 10 } },
      { package: 'org.example.lite', name: 'Netflix Lite', stats: { rating: { avg: 3 }, downloads: 500 } },
      { package: 'org.example.watch', name: 'Watch Netflix', stats: { rating: { avg: 5 }, downloads: 100 } },
      { package: 'org.example.super', name: 'SuperNetflix', stats: { rating: { avg: 5 }, downloads: 1000 } },
      { package: 'org.example.desc', name: 'Video player', summary: 'Watch netflix anywhere', stats: { rating: { avg: 5 }, downloads: 10000 } },
      { package: 'netflix.other', name: 'Video library', stats: { rating: { avg: 4.9 }, downloads: 20000 } },
      { package: 'org.example.invalid', name: 'Netflix test', stats: { rating: { avg: 8 }, downloads: -1 } },
    ];
    globalThis.fetch = async input => {
      assert.equal(new URL(input).pathname.endsWith('/limit=40'), true);
      return json({ datalist: { list: apps } });
    };
    const response = await catalog(new Request(`${origin}/api/catalog?source=aptoide&q=netflix`));
    assert.equal(response.status, 200);
    const result = (await response.json()).items;
    assert.deepEqual(result.map(item => item.id), [
      'org.example.natflix', 'org.example.netflix', 'org.example.lite', 'org.example.invalid',
      'org.example.watch', 'org.example.super', 'org.example.desc', 'netflix.other',
    ]);
    assert.equal(result[0].name, 'Nétflix', 'exact accent-insensitive names sort by rating');
    assert.equal(result[1].name, 'Netflix');
    assert.equal(result[2].name, 'Netflix Lite');
    assert.equal(result[3].name, 'Netflix test');
    assert.equal(result[4].name, 'Watch Netflix');
    assert.equal(result[5].name, 'SuperNetflix');
    assert.equal(result[6].description, 'Watch netflix anywhere');
    assert.equal(result[0].rating, 4.8);
    assert.equal(result[0].downloads, 10);
    assert.equal('rating' in result[3], false);
    assert.equal('downloads' in result[3], false);
  });

  await t.test('los paquetes oficiales canónicos aparecen primero entre nombres idénticos', async () => {
    globalThis.fetch = async input => {
      const query = new URL(input).pathname;
      if (query.includes('netflix')) return json({ datalist: { list: [
        { package: 'com.netflix.sv1', name: 'Netflix', stats: { rating: { avg: 4.4 }, downloads: 997 } },
        { package: 'com.netflix.mediaclient', name: 'Netflix', developer: { name: 'Netflix, Inc.' }, stats: { rating: { avg: 3.42 }, downloads: 1_000_000_000 } },
      ] } });
      return json({ datalist: { list: [
        { package: 'de.eplus.mappecc.client.android.whatsappsim', name: 'WhatsApp SIM', stats: { rating: { avg: 5 }, downloads: 100_000 } },
        { package: 'com.whatsapp', name: 'WhatsApp Messenger', developer: { name: 'WhatsApp Inc.' }, stats: { rating: { avg: 4.11 }, downloads: 2_000_000_000 } },
      ] } });
    };
    const netflix = await catalog(new Request(`${origin}/api/catalog?source=aptoide&q=netflix`));
    const whatsapp = await catalog(new Request(`${origin}/api/catalog?source=aptoide&q=whatsapp`));
    assert.equal((await netflix.json()).items[0].id, 'com.netflix.mediaclient');
    assert.equal((await whatsapp.json()).items[0].id, 'com.whatsapp');
  });

  await t.test('deduplica fuentes conservando metadatos y limita tras ordenar', async () => {
    const aptoideList = Array.from({ length: 39 }, (_, index) => ({
      package: `org.example.match${index}`,
      name: `A Netflix client ${index}`,
      stats: { rating: { avg: 4 }, downloads: 100 },
    }));
    aptoideList.push({ package: 'org.netflix.official', name: 'Netflix', developer: { name: 'Netflix, Inc.' }, file: { vername: '9.1' }, size: 1000, stats: { rating: { avg: 4.6 }, downloads: 100000 } });
    globalThis.fetch = async input => {
      const url = new URL(input);
      if (url.hostname === 'search.f-droid.org') return json({ apps: [{ name: 'Netflix', summary: 'Official client', icon: 'https://example.org/icon.png', url: 'https://f-droid.org/en/packages/org.netflix.official/' }] });
      if (url.hostname === 'f-droid.org') return json({ packageName: 'org.netflix.official', suggestedVersionCode: 1, packages: [{ versionCode: 1 }] });
      return json({ datalist: { list: aptoideList } });
    };
    const response = await catalog(new Request(`${origin}/api/catalog?q=netflix`));
    const result = (await response.json()).items;
    assert.equal(response.status, 200);
    assert.equal(result.length, 40);
    assert.equal(result[0].name, 'Netflix');
    assert.equal(result[0].rating, 4.6, 'the duplicate with richer metadata wins');
    assert.equal(result.some(item => item.id === 'org.netflix.official'), true);
  });

  await t.test('sin consulta ordena listados de Aptoide por rating y descargas', async () => {
    globalThis.fetch = async () => json({ datalist: { list: [
      { package: 'org.example.low', name: 'Low', stats: { rating: { avg: 3 }, downloads: 999999 } },
      { package: 'org.example.high', name: 'High', stats: { rating: { avg: 4.9 }, downloads: 2 } },
      { package: 'org.example.tie', name: 'Tie', stats: { rating: { avg: 4.9 }, downloads: 100 } },
    ] } });
    const response = await catalog(new Request(`${origin}/api/catalog?source=aptoide`));
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).items.map(item => item.id), ['org.example.tie', 'org.example.high', 'org.example.low']);
  });

  await t.test('sin fuente combina F-Droid y Aptoide, deduplica y tolera un proveedor caído', async () => {
    const queries = [];
    let aptoideDown = false;
    globalThis.fetch = async input => {
      const url = new URL(input);
      if (url.hostname === 'search.f-droid.org') { queries.push(url.searchParams.get('q')); return json({ apps: [{ name: 'Dup', url: 'https://f-droid.org/en/packages/org.dup/' }] }); }
      if (url.hostname === 'f-droid.org') return json({ packageName: 'org.dup', suggestedVersionCode: 1, packages: [{ versionCode: 1 }] });
      if (aptoideDown) return new Response('x', { status: 500 });
      return json({ datalist: { list: [{ package: 'org.dup', name: 'Dup Aptoide' }, { package: 'org.only', name: 'Only' }] } });
    };
    const response = await catalog(new Request(`${origin}/api/catalog`));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.source, 'all');
    assert.deepEqual(body.items.map(item => item.id), ['org.dup', 'org.only']);
    assert.equal(body.items[0].downloadUrl, 'https://f-droid.org/repo/org.dup_1.apk');
    assert.equal(queries[0], 'app');
    aptoideDown = true;
    const partial = await catalog(new Request(`${origin}/api/catalog?q=dup`));
    assert.deepEqual((await partial.json()).items.map(item => item.id), ['org.dup']);
  });

  await t.test('F-Droid conserva el resultado sin enlace ante fallo de metadatos', async () => {
    globalThis.fetch = async input => new URL(input).hostname === 'search.f-droid.org'
      ? json({ apps: [{ name: 'Unavailable', url: 'https://f-droid.org/en/packages/org.example.app/' }] })
      : new Response('', { status: 404 });
    const response = await search('fdroid');
    assert.equal(response.status, 200);
    assert.equal((await response.json()).items[0].downloadUrl, null);
  });

  await t.test('F-Droid comunica errores del catálogo', async () => {
    globalThis.fetch = async () => new Response('', { status: 503 });
    assert.equal((await search('fdroid')).status, 502);
    globalThis.fetch = async () => json({ apps: {} });
    assert.equal((await search('fdroid')).status, 502);
  });

  for (const source of ['fdroid', 'aptoide']) {
    await t.test(`${source} rechaza JSON malformado del catálogo`, async () => {
      globalThis.fetch = async () => new Response('{', { status: 200 });
      const response = await search(source);
      assert.equal(response.status, 502);
      assert.deepEqual(await response.json(), { error: 'Respuesta de catálogo inválida' });
    });
  }

  await t.test('APKCube envía búsqueda autenticada y normaliza resultados', async () => {
    globalThis.fetch = async (input, options) => {
      const url = new URL(input);
      assert.equal(url.origin + url.pathname, 'https://apkcube.com/api/v1/apps');
      assert.equal(url.searchParams.get('q'), 'hello world');
      assert.equal(options.headers.Authorization, 'Bearer akc_test-key');
      return json({ items: [{ packageName: 'org.example.app', name: 'Example', downloadUrl: 'https://evil.example/app.apk' }, { packageName: 42, name: 'Invalid' }] });
    };
    const response = await search('apkcube', ' hello world ');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { demo: false, source: 'apkcube', items: [{ id: 'org.example.app', name: 'Example', description: '', category: 'Herramientas', downloadUrl: null }] });
  });

  await t.test('APKCube trata configuración, límites, red y respuestas inválidas', async () => {
    delete process.env.APKCUBE_API_KEY;
    globalThis.fetch = async () => { throw new Error('No debe contactar al proveedor'); };
    assert.equal((await search('apkcube')).status, 503);
    process.env.APKCUBE_API_KEY = 'akc_test-key';
    globalThis.fetch = async () => new Response('', { status: 429 });
    assert.equal((await search('apkcube')).status, 429);
    globalThis.fetch = async () => new Response('', { status: 500 });
    assert.equal((await search('apkcube')).status, 502);
    globalThis.fetch = async () => { throw new Error('offline'); };
    assert.equal((await search('apkcube')).status, 502);
    globalThis.fetch = async () => new Response('{');
    assert.equal((await search('apkcube')).status, 502);
    globalThis.fetch = async () => json({ items: {} });
    assert.equal((await search('apkcube')).status, 502);
    globalThis.fetch = async () => new Response('x'.repeat(1024 * 1024 + 1));
    assert.equal((await search('apkcube')).status, 502);
  });
});
