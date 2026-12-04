import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as setup } from '../src/app/api/admin/setup/route.js';
import { POST as login } from '../src/app/api/admin/login/route.js';
import { POST as logout } from '../src/app/api/admin/logout/route.js';
import { GET as status } from '../src/app/api/admin/status/route.js';
import { GET as catalog } from '../src/app/api/catalog/route.js';
import { POST as save } from '../src/app/api/drive/save/route.js';

const origin = 'http://localhost:3000';
const setupToken = 'test-only-bootstrap-token-123456789';
const credentials = { username: 'admin.test', password: 'test-password-123' };

function request(route, { method = 'GET', data, raw, cookie, requestOrigin = origin } = {}) {
  const headers = {};
  if (requestOrigin !== null) headers.origin = requestOrigin;
  if (cookie) headers.cookie = cookie;
  if (data !== undefined || raw !== undefined) headers['content-type'] = 'application/json';
  return new Request(`${origin}${route}`, { method, headers, body: raw ?? (data === undefined ? undefined : JSON.stringify(data)) });
}

async function json(handler, req, expectedStatus) {
  const response = await handler(req);
  assert.equal(response.status, expectedStatus);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return { response, body: await response.json() };
}

test('API admin, bootstrap, origen y demo sin servicios externos', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'research-apps-test-'));
  const vars = ['BACKEND_DATA_FILE', 'BACKEND_ENCRYPTION_KEY', 'ADMIN_SETUP_TOKEN', 'APP_ORIGIN', 'BACKEND_DEMO'];
  const previous = Object.fromEntries(vars.map(key => [key, process.env[key]]));
  Object.assign(process.env, {
    BACKEND_DATA_FILE: path.join(dir, 'state.enc'),
    BACKEND_ENCRYPTION_KEY: 'ab'.repeat(32),
    ADMIN_SETUP_TOKEN: setupToken,
    APP_ORIGIN: origin,
    BACKEND_DEMO: 'true',
  });
  t.after(async () => {
    for (const key of vars) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    await rm(dir, { recursive: true, force: true });
  });

  await t.test('estado inicial y acceso antes de configurar', async () => {
    assert.deepEqual((await json(status, request('/api/admin/status'), 200)).body,
      { configured: false, authenticated: false, driveConnected: false, demo: true });
    await json(catalog, request('/api/catalog?q=demo'), 200);
  });

  await t.test('bootstrap valida origen, JSON, token y credenciales', async () => {
    const payload = { setupToken, ...credentials };
    await json(setup, request('/api/admin/setup', { method: 'POST', data: payload, requestOrigin: 'https://evil.example' }), 403);
    await json(setup, request('/api/admin/setup', { method: 'POST', data: payload, requestOrigin: null }), 403);
    await json(setup, request('/api/admin/setup', { method: 'POST', raw: '{' }), 400);
    await json(setup, request('/api/admin/setup', { method: 'POST', data: { ...payload, setupToken: 'incorrect' } }), 403);
    await json(setup, request('/api/admin/setup', { method: 'POST', data: { ...payload, password: 'short' } }), 400);
    assert.deepEqual((await json(setup, request('/api/admin/setup', { method: 'POST', data: payload }), 200)).body, { configured: true });
    await json(setup, request('/api/admin/setup', { method: 'POST', data: payload }), 409);
    const stored = await readFile(process.env.BACKEND_DATA_FILE);
    assert.equal(stored.includes(Buffer.from(credentials.password)), false);
  });

  await t.test('inicio y cierre de sesión cambian el estado observable', async () => {
    await json(login, request('/api/admin/login', { method: 'POST', data: { ...credentials, password: 'wrong-password' } }), 401);
    const { response, body } = await json(login, request('/api/admin/login', { method: 'POST', data: credentials }), 200);
    assert.deepEqual(body, { authenticated: true });
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    const cookie = setCookie.split(';')[0];
    assert.equal((await json(status, request('/api/admin/status', { cookie }), 200)).body.authenticated, true);
    await json(logout, request('/api/admin/logout', { method: 'POST', cookie, requestOrigin: 'https://evil.example' }), 403);
    assert.equal((await json(status, request('/api/admin/status', { cookie }), 200)).body.authenticated, true);
    const result = await json(logout, request('/api/admin/logout', { method: 'POST', cookie }), 200);
    assert.deepEqual(result.body, { authenticated: false });
    assert.match(result.response.headers.get('set-cookie'), /Max-Age=0/i);
    assert.equal((await json(status, request('/api/admin/status', { cookie }), 200)).body.authenticated, false);
  });

  await t.test('demo valida entradas y nunca requiere credenciales externas', async () => {
    await json(catalog, request('/api/catalog?q=x'), 400);
    const result = (await json(catalog, request('/api/catalog?q=demo'), 200)).body;
    assert.equal(result.demo, true);
    assert.equal(result.source, 'demo');
    assert.ok(result.items.length > 0);
    assert.ok(result.items.every(item => item.downloadUrl === null));
    await json(save, request('/api/drive/save', { method: 'POST', data: { url: 'https://example.com/app.apk' }, requestOrigin: 'https://evil.example' }), 403);
    await json(save, request('/api/drive/save', { method: 'POST', data: {} }), 400);
    const saved = (await json(save, request('/api/drive/save', { method: 'POST', data: { url: 'https://f-droid.org/repo/org.example.app_1.apk' } }), 200)).body;
    assert.equal(saved.demo, true);
    assert.equal(saved.saved, false);
  });
});
