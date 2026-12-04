import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import dns from 'node:dns/promises';
import https from 'node:https';
import { saveApk, transaction } from '../src/lib/backend.js';

test('la descarga activa vence a los 120 segundos y libera la ranura', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'download-test-'));
  const keys = ['BACKEND_DATA_FILE', 'BACKEND_ENCRYPTION_KEY', 'APP_ORIGIN', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'BACKEND_DEMO'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, { BACKEND_DATA_FILE: path.join(dir, 'state'), BACKEND_ENCRYPTION_KEY: 'ab'.repeat(32), APP_ORIGIN: 'http://localhost:3000', GOOGLE_CLIENT_ID: 'test', GOOGLE_CLIENT_SECRET: 'test', BACKEND_DEMO: 'false' });
  const lookup = dns.lookup, get = https.get, fetch = globalThis.fetch, setTimer = globalThis.setTimeout;
  t.after(async () => {
    dns.lookup = lookup; https.get = get; globalThis.fetch = fetch; globalThis.setTimeout = setTimer;
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    await rm(dir, { recursive: true, force: true });
  });
  await transaction(state => { state.admin = {}; state.drive = { refreshToken: 'test' }; });
  dns.lookup = async () => [{ address: '8.8.8.8', family: 4 }];
  globalThis.fetch = async url => String(url).includes('f-droid.org/api/')
    ? Response.json({ packageName: 'org.example.app', suggestedVersionCode: 1, packages: [{ versionCode: 1 }] })
    : Response.json({ access_token: 'test' });
  let deadline, response, destroyed = false;
  globalThis.setTimeout = (fn, delay, ...args) => {
    if (delay === 120000) { deadline = fn; return setTimer(() => {}, delay); }
    return setTimer(fn, delay, ...args);
  };
  https.get = (_url, _options, callback) => {
    const req = new EventEmitter();
    req.destroy = () => { destroyed = true; };
    response = new EventEmitter(); response.statusCode = 200; response.headers = {};
    queueMicrotask(() => callback(response));
    return req;
  };
  const request = () => new Request('http://localhost:3000/api/drive/save', { method: 'POST', headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://f-droid.org/repo/org.example.app_1.apk' }) });
  const first = saveApk(request());
  while (!deadline) await new Promise(resolve => setImmediate(resolve));
  response.emit('data', Buffer.from('PK\x03\x04'));
  deadline();
  await assert.rejects(first, /Download timeout/);
  assert.equal(destroyed, true);
  // A second attempt must get past the single-download guard.
  deadline = undefined;
  const second = saveApk(request());
  while (!deadline) await new Promise(resolve => setImmediate(resolve));
  deadline();
  await assert.rejects(second, /Download timeout/);
});
