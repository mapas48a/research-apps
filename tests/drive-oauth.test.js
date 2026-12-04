import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as setup } from '../src/app/api/admin/setup/route.js';
import { POST as login } from '../src/app/api/admin/login/route.js';
import { POST as logout } from '../src/app/api/admin/logout/route.js';
import { transaction } from '../src/lib/backend.js';
import { GET as status } from '../src/app/api/admin/status/route.js';
import { POST as connect } from '../src/app/api/drive/connect/route.js';
import { GET as callback } from '../src/app/api/drive/callback/route.js';
import { POST as save } from '../src/app/api/drive/save/route.js';

const origin = 'http://localhost:3000';
const credentials = { username: 'oauth.test', password: 'test-password-123' };
const bootstrap = 'test-only-bootstrap-token-123456789';

function request(route, { method = 'GET', cookie, data, requestOrigin = origin } = {}) {
  const headers = {};
  if (requestOrigin !== null) headers.origin = requestOrigin;
  if (cookie) headers.cookie = cookie;
  if (data !== undefined) headers['content-type'] = 'application/json';
  return new Request(`${origin}${route}`, { method, headers, body: data === undefined ? undefined : JSON.stringify(data) });
}

test('OAuth Drive protege state y sesión, usa PKCE y conserva refresh token', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'research-oauth-test-'));
  const vars = ['BACKEND_DATA_FILE', 'BACKEND_ENCRYPTION_KEY', 'ADMIN_SETUP_TOKEN', 'APP_ORIGIN', 'BACKEND_DEMO', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'];
  const previous = Object.fromEntries(vars.map(key => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, {
    BACKEND_DATA_FILE: path.join(dir, 'state.enc'), BACKEND_ENCRYPTION_KEY: 'ab'.repeat(32),
    ADMIN_SETUP_TOKEN: bootstrap, APP_ORIGIN: origin, BACKEND_DEMO: 'false',
    GOOGLE_CLIENT_ID: 'fake-client-id', GOOGLE_CLIENT_SECRET: 'fake-client-secret',
  });
  t.after(async () => {
    globalThis.fetch = originalFetch;
    for (const key of vars) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    await rm(dir, { recursive: true, force: true });
  });

  assert.equal((await setup(request('/api/admin/setup', { method: 'POST', data: { setupToken: bootstrap, ...credentials } }))).status, 200);
  for (const invalidation of ['logout', 'expired']) {
    const loginResponse = await login(request('/api/admin/login', { method: 'POST', data: credentials }));
    const raceCookie = loginResponse.headers.get('set-cookie').split(';')[0];
    const startResponse = await connect(request('/api/drive/connect', { method: 'POST', cookie: raceCookie }));
    const state = new URL((await startResponse.json()).url).searchParams.get('state');
    let signalExchange, releaseExchange;
    const exchangeStarted = new Promise(resolve => { signalExchange = resolve; });
    const exchangeReleased = new Promise(resolve => { releaseExchange = resolve; });
    globalThis.fetch = async () => {
      signalExchange();
      await exchangeReleased;
      return Response.json({ access_token: 'fake-access', refresh_token: 'race-refresh' });
    };
    const pendingCallback = callback(request(`/api/drive/callback?code=fake-code&state=${state}`, { cookie: raceCookie }));
    await exchangeStarted;
    if (invalidation === 'logout') {
      assert.equal((await logout(request('/api/admin/logout', { method: 'POST', cookie: raceCookie }))).status, 200);
    } else {
      const session = createHash('sha256').update(raceCookie.split('=')[1]).digest('hex');
      await transaction(state => { state.sessions[session] = Date.now() - 1; });
    }
    releaseExchange();
    assert.equal((await pendingCallback).status, 403);
    assert.equal((await (await status(request('/api/admin/status'))).json()).driveConnected, false);
  }

  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    const target = String(url);
    calls.push({ target, options });
    if (target === 'https://oauth2.googleapis.com/token') {
      const params = new URLSearchParams(options.body);
      if (params.get('grant_type') === 'authorization_code') {
        return Response.json({ access_token: 'fake-access', refresh_token: 'fake-refresh' });
      }
      if (params.get('grant_type') === 'refresh_token') return new Response('', { status: 400 });
    }
    if (target === 'https://f-droid.org/api/v1/packages/org.example.app') {
      return Response.json({ packageName: 'org.example.app', suggestedVersionCode: 1, packages: [{ versionCode: 1 }] });
    }
    throw new Error(`Red no permitida en test: ${target}`);
  };

  async function session() {
    const response = await login(request('/api/admin/login', { method: 'POST', data: credentials }));
    assert.equal(response.status, 200);
    return response.headers.get('set-cookie').split(';')[0];
  }
  const cookie = await session();
  const otherCookie = await session();
  assert.equal((await connect(request('/api/drive/connect', { method: 'POST' }))).status, 401);
  assert.equal((await connect(request('/api/drive/connect', { method: 'POST', cookie, requestOrigin: 'https://evil.example' }))).status, 403);
  async function cancellationState() {
    const response = await connect(request('/api/drive/connect', { method: 'POST', cookie }));
    assert.equal(response.status, 200);
    return new URL((await response.json()).url).searchParams.get('state');
  }
  assert.equal((await callback(request('/api/drive/callback?error=access_denied', { cookie }))).status, 400);
  let cancelledState = await cancellationState();
  let cancellationUrl = `/api/drive/callback?error=access_denied&error_description=secret-external-message&state=${cancelledState}`;
  assert.equal((await callback(request(cancellationUrl))).status, 403);
  assert.equal((await callback(request(cancellationUrl, { cookie: otherCookie }))).status, 403);
  assert.equal((await callback(request('/api/drive/callback?error=access_denied&state=wrong', { cookie }))).status, 403);
  assert.equal((await callback(request(`/api/drive/callback?error=other&state=${cancelledState}`, { cookie }))).status, 400);
  const [cancelled, replay] = await Promise.all([callback(request(cancellationUrl, { cookie })), callback(request(cancellationUrl, { cookie }))]);
  assert.equal(cancelled.status, 303);
  assert.equal(cancelled.headers.get('location'), `${origin}/?drive=cancelled`);
  assert.equal(replay.status, 403);
  assert.equal(calls.length, 0);
  assert.equal((await (await status(request('/api/admin/status', { cookie }))).json()).driveConnected, false);

  cancelledState = await cancellationState();
  await transaction(state => { state.oauth[createHash('sha256').update(cancelledState).digest('hex')].expires = Date.now() - 1; });
  cancellationUrl = `/api/drive/callback?error=access_denied&state=${cancelledState}`;
  assert.equal((await callback(request(cancellationUrl, { cookie }))).status, 403);
  assert.equal(calls.length, 0);

  const start = await connect(request('/api/drive/connect', { method: 'POST', cookie }));
  assert.equal(start.status, 200);
  const auth = new URL((await start.json()).url);
  assert.equal(`${auth.origin}${auth.pathname}`, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(auth.searchParams.get('client_id'), 'fake-client-id');
  assert.equal(auth.searchParams.get('redirect_uri'), `${origin}/api/drive/callback`);
  assert.equal(auth.searchParams.get('response_type'), 'code');
  assert.equal(auth.searchParams.get('scope'), 'https://www.googleapis.com/auth/drive.file');
  assert.equal(auth.searchParams.get('access_type'), 'offline');
  assert.equal(auth.searchParams.get('code_challenge_method'), 'S256');
  const state = auth.searchParams.get('state');
  assert.match(state, /^[A-Za-z0-9_-]{43}$/);
  const callbackUrl = `/api/drive/callback?code=fake-code&state=${encodeURIComponent(state)}`;
  assert.equal((await callback(request('/api/drive/callback?code=fake-code'))).status, 400);
  assert.equal((await callback(request('/api/drive/callback?code=fake-code&state=wrong', { cookie }))).status, 403);
  assert.equal((await callback(request(callbackUrl))).status, 403);
  assert.equal((await callback(request(callbackUrl, { cookie: otherCookie }))).status, 403);
  assert.equal(calls.length, 0);
  const completed = await callback(request(callbackUrl, { cookie }));
  assert.equal(completed.status, 303);
  assert.equal(completed.headers.get('location'), `${origin}/?drive=connected`);
  assert.equal(calls.length, 1);
  const exchange = new URLSearchParams(calls[0].options.body);
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.redirect, 'error');
  assert.equal(exchange.get('code'), 'fake-code');
  assert.equal(exchange.get('grant_type'), 'authorization_code');
  assert.equal(exchange.get('redirect_uri'), `${origin}/api/drive/callback`);
  assert.equal(exchange.get('client_id'), 'fake-client-id');
  assert.equal(exchange.get('client_secret'), 'fake-client-secret');
  assert.equal(createHash('sha256').update(exchange.get('code_verifier')).digest('base64url'), auth.searchParams.get('code_challenge'));
  assert.equal((await callback(request(callbackUrl, { cookie }))).status, 403);
  assert.equal(calls.length, 1);
  assert.equal((await (await status(request('/api/admin/status', { cookie }))).json()).driveConnected, true);
  assert.equal((await readFile(process.env.BACKEND_DATA_FILE)).includes(Buffer.from('fake-refresh')), false);

  // A rejected refresh stops before DNS, download or upload; inspect the real refresh request.
  const saved = await save(request('/api/drive/save', { method: 'POST', data: { url: 'https://f-droid.org/repo/org.example.app_1.apk' } }));
  assert.equal(saved.status, 502);
  assert.equal(calls.length, 3);
  const refresh = new URLSearchParams(calls[2].options.body);
  assert.equal(calls[2].target, 'https://oauth2.googleapis.com/token');
  assert.equal(refresh.get('grant_type'), 'refresh_token');
  assert.equal(refresh.get('refresh_token'), 'fake-refresh');
});
