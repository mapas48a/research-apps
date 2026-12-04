import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as setup } from '../src/app/api/admin/setup/route.js';
import { GET as catalog } from '../src/app/api/catalog/route.js';

const origin = 'http://localhost:3000';
const token = 'provider-test-bootstrap-token-123456';
const json = value => Response.json(value);
const search = (source, q = 'example') => catalog(new Request(`${origin}/api/catalog?source=${source}&q=${encodeURIComponent(q)}`));

test('integración de proveedores con respuestas simuladas', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'providers-test-'));
  const keys = ['BACKEND_DATA_FILE', 'BACKEND_ENCRYPTION_KEY', 'ADMIN_SETUP_TOKEN', 'APP_ORIGIN', 'BACKEND_DEMO', 'APKCUBE_API_KEY'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, { BACKEND_DATA_FILE: path.join(dir, 'state.enc'), BACKEND_ENCRYPTION_KEY: 'ab'.repeat(32), ADMIN_SETUP_TOKEN: token, APP_ORIGIN: origin, BACKEND_DEMO: 'false', APKCUBE_API_KEY: 'akc_test-key' });
  t.after(async () => {
    globalThis.fetch = originalFetch;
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
      { id: 'org.example.good', name: 'Good', description: 'Descripción', downloadUrl: 'https://f-droid.org/repo/org.example.good_42.apk' },
      { id: 'org.example.bad', name: 'Mismatch', description: '', downloadUrl: null },
      { id: 'org.example.missing', name: 'Missing version', description: '', downloadUrl: null },
    ] });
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
    assert.deepEqual(await response.json(), { demo: false, source: 'apkcube', items: [{ id: 'org.example.app', name: 'Example', description: '', downloadUrl: null }] });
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
