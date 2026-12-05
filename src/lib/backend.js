import { randomBytes, scryptSync, timingSafeEqual, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';
import https from 'node:https';
import net from 'node:net';
import { searchApkCube } from './apkcube.js';

const COOKIE = 'admin_session';
const MAX_APK = 50 * 1024 * 1024;
const MAX_BODY = 16 * 1024;
const BODY_TIMEOUT = 15000;
const empty = () => ({ admin: null, sessions: {}, oauth: {}, drive: null });
let queue = Promise.resolve();
const rates = new Map();
let saving = false;
function limit(name, max) {
  const now = Date.now(); let entry = rates.get(name);
  if (!entry || now - entry.start >= 60000) { entry = { start: now, count: 0 }; rates.set(name, entry); }
  if (++entry.count > max) throw new ApiError(429, 'Demasiadas solicitudes; inténtalo más tarde');
}
async function requireConfigured() { const state = await snapshot(); if (!state.admin) throw new ApiError(503, 'Aplicación no configurada'); return state; }
export class ApiError extends Error { constructor(status, message) { super(message); this.status = status; } }
function secret() {
  const raw = process.env.BACKEND_ENCRYPTION_KEY || '';
  if (!/^[a-fA-F0-9]{64}$/.test(raw)) throw new ApiError(503, 'BACKEND_ENCRYPTION_KEY debe contener 64 caracteres hexadecimales');
  return Buffer.from(raw, 'hex');
}
function file() { return path.resolve(process.env.BACKEND_DATA_FILE || '.backend-data/state.enc'); }
async function load() {
  const key = secret();
  let data;
  try { data = await fs.readFile(file()); } catch (e) { if (e.code === 'ENOENT') return empty(); throw e; }
  if (data.length < 29 || data[0] !== 1) throw new Error('Invalid encrypted state');
  const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(1, 13));
  decipher.setAuthTag(data.subarray(13, 29));
  return JSON.parse(Buffer.concat([decipher.update(data.subarray(29)), decipher.final()]).toString('utf8'));
}
async function save(state) {
  const key = secret(), iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(state)), cipher.final()]);
  const data = Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), encrypted]);
  const target = file(); await fs.mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  const temp = `${target}.${randomBytes(12).toString('hex')}.tmp`;
  try { await fs.writeFile(temp, data, { mode: 0o600, flag: 'wx' }); await fs.rename(temp, target); }
  finally { await fs.unlink(temp).catch(() => {}); }
}
// Serializes read-modify-write in one Node process, not across replicas.
export function transaction(fn) {
  const task = queue.then(async () => { const state = await load(); const result = await fn(state); await save(state); return result; });
  queue = task.catch(() => {}); return task;
}
export async function snapshot() { await queue; return load(); }
function token() { return randomBytes(32).toString('base64url'); }
function digest(value) { return createHash('sha256').update(value).digest('hex'); }
function equal(a, b) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
function origin(req) {
  const configured = process.env.APP_ORIGIN;
  if (!configured) throw new ApiError(503, 'APP_ORIGIN no configurado');
  let url; try { url = new URL(configured); } catch { throw new ApiError(503, 'APP_ORIGIN inválido'); }
  if (url.origin !== configured || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)))) throw new ApiError(503, 'APP_ORIGIN debe ser un origen HTTPS o localhost');
  if (req.headers.get('origin') !== configured) throw new ApiError(403, 'Origin no permitido');
  return configured;
}
export async function body(req) {
  const bytes = await limitedRequestBody(req);
  let value; try { value = JSON.parse(bytes.toString('utf8')); } catch { throw new ApiError(400, 'JSON inválido'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'Se requiere un objeto JSON');
  return value;
}
async function limitedRequestBody(req) {
  if (!req.body) throw new ApiError(400, 'Falta cuerpo');
  const reader = req.body.getReader(); let size = 0; const parts = [];
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new ApiError(408, 'Tiempo de lectura agotado')), BODY_TIMEOUT); });
  try {
    while (true) {
      const { done, value } = await Promise.race([reader.read(), timeout]);
      if (done) break;
      size += value.length;
      if (size > MAX_BODY) throw new ApiError(413, 'Cuerpo demasiado grande');
      parts.push(Buffer.from(value));
    }
    return Buffer.concat(parts);
  } catch (error) {
    // Cancellation can itself never settle; do not delay the response for it.
    try { Promise.resolve(reader.cancel()).catch(() => {}); } catch { /* Best effort. */ }
    throw error;
  } finally {
    clearTimeout(timer);
    reader.releaseLock();
  }
}
function cookie(req) { const entry = (req.headers.get('cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith(`${COOKIE}=`)); return entry?.slice(COOKIE.length + 1) || ''; }
function validSession(state, req) { const value = cookie(req); return value && state.sessions[digest(value)] > Date.now(); }
export async function requireAdmin(req, mutation = false) { if (mutation) origin(req); const state = await snapshot(); if (!validSession(state, req)) throw new ApiError(401, 'No autenticado'); return state; }
function sessionCookie(value, maxAge) { return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.APP_ORIGIN?.startsWith('https:') ? '; Secure' : ''}`; }
export async function setup(req) {
  origin(req); const input = await body(req); const setupToken = process.env.ADMIN_SETUP_TOKEN || '';
  if (setupToken.length < 32) throw new ApiError(503, 'ADMIN_SETUP_TOKEN debe tener al menos 32 caracteres');
  if (typeof input.setupToken !== 'string' || !equal(input.setupToken, setupToken)) throw new ApiError(403, 'Token de instalación inválido');
  if (typeof input.username !== 'string' || !/^[A-Za-z0-9._-]{3,64}$/.test(input.username)) throw new ApiError(400, 'Usuario: 3–64 caracteres alfanuméricos, punto, guion o guion bajo');
  if (typeof input.password !== 'string' || input.password.length < 12 || Buffer.byteLength(input.password) > 1024) throw new ApiError(400, 'Contraseña: entre 12 caracteres y 1024 bytes');
  const salt = randomBytes(16).toString('hex'); const hash = scryptSync(input.password, salt, 64).toString('hex');
  await transaction(state => { if (state.admin) throw new ApiError(409, 'Ya configurado'); state.admin = { username: input.username, salt, hash }; });
  return { configured: true };
}
export async function login(req) {
  origin(req); limit('login', 10); const input = await body(req); if (typeof input.username !== 'string' || typeof input.password !== 'string' || Buffer.byteLength(input.password) > 1024) throw new ApiError(400, 'Credenciales inválidas');
  const session = token(); await transaction(state => {
    if (!state.admin || !equal(input.username, state.admin.username) || !equal(scryptSync(input.password, state.admin.salt, 64).toString('hex'), state.admin.hash)) throw new ApiError(401, 'Credenciales inválidas');
    for (const [key, expiry] of Object.entries(state.sessions)) if (expiry <= Date.now()) delete state.sessions[key];
    state.sessions[digest(session)] = Date.now() + 8 * 3600 * 1000;
  });
  return Response.json({ authenticated: true }, { headers: { 'Set-Cookie': sessionCookie(session, 28800), 'Cache-Control': 'no-store' } });
}
export async function logout(req) { origin(req); await transaction(state => { delete state.sessions[digest(cookie(req))]; }); return Response.json({ authenticated: false }, { headers: { 'Set-Cookie': sessionCookie('', 0), 'Cache-Control': 'no-store' } }); }
export async function status(req) { const state = await snapshot(); return { configured: !!state.admin, authenticated: !!validSession(state, req), driveConnected: !!state.drive, demo: process.env.BACKEND_DEMO === 'true' }; }
function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID, clientSecret = process.env.GOOGLE_CLIENT_SECRET, base = process.env.APP_ORIGIN;
  if (!clientId || !clientSecret || !base) throw new ApiError(503, 'Google OAuth no configurado');
  return { clientId, clientSecret, redirectUri: `${base}/api/drive/callback` };
}
export async function connect(req) {
  await requireAdmin(req, true); const config = googleConfig(); const stateToken = token(), verifier = token();
  await transaction(state => { state.oauth = {}; state.oauth[digest(stateToken)] = { verifier, session: digest(cookie(req)), expires: Date.now() + 600000 }; });
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  for (const [key, value] of Object.entries({ client_id: config.clientId, redirect_uri: config.redirectUri, response_type: 'code', scope: 'https://www.googleapis.com/auth/drive.file', access_type: 'offline', prompt: 'consent', state: stateToken, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' })) url.searchParams.set(key, value);
  return { url: url.toString() };
}
async function googleToken(params) {
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params), signal: AbortSignal.timeout(15000), redirect: 'error' });
  if (!res.ok) throw new ApiError(502, 'Google rechazó la solicitud de token');
  const data = await res.json(); if (typeof data.access_token !== 'string') throw new ApiError(502, 'Respuesta OAuth inválida'); return data;
}
export async function callback(req) {
  const url = new URL(req.url), code = url.searchParams.get('code'), stateToken = url.searchParams.get('state'), error = url.searchParams.get('error');
  const cancelled = error === 'access_denied' && !code;
  if ((!cancelled && (!code || error)) || !stateToken || (code && code.length > 4096) || stateToken.length > 128) throw new ApiError(400, 'Callback OAuth inválido');
  const config = googleConfig();
  const pending = await transaction(state => { const key = digest(stateToken), item = state.oauth[key]; delete state.oauth[key]; if (!item || item.expires <= Date.now() || !validSession(state, req) || !equal(item.session, digest(cookie(req)))) throw new ApiError(403, 'Estado OAuth inválido o caducado'); return item; });
  if (cancelled) return Response.redirect(`${process.env.APP_ORIGIN}/?drive=cancelled`, 303);
  const data = await googleToken({ code, client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.redirectUri, grant_type: 'authorization_code', code_verifier: pending.verifier });
  if (typeof data.refresh_token !== 'string') throw new ApiError(502, 'Google no proporcionó refresh token; revoca el acceso y vuelve a conectar');
  await transaction(state => { if (!validSession(state, req) || !equal(pending.session, digest(cookie(req)))) throw new ApiError(403, 'Estado OAuth inválido o caducado'); state.drive = { refreshToken: data.refresh_token }; });
  return Response.redirect(`${process.env.APP_ORIGIN}/?drive=connected`, 303);
}
async function accessToken(state) { const config = googleConfig(); if (!state.drive?.refreshToken) throw new ApiError(409, 'Drive no conectado'); return (await googleToken({ client_id: config.clientId, client_secret: config.clientSecret, refresh_token: state.drive.refreshToken, grant_type: 'refresh_token' })).access_token; }
function publicIp(ip) {
  if (net.isIP(ip) === 4) { const p = ip.split('.').map(Number); return !(p[0] === 0 || p[0] === 10 || p[0] === 127 || p[0] >= 224 || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && (p[1] === 168 || p[1] === 0 || p[1] === 2)) || (p[0] === 198 && (p[1] === 18 || p[1] === 19 || p[1] === 51)) || (p[0] === 203 && p[1] === 0 && p[2] === 113)); }
  // IPv6 is intentionally unsupported rather than risking mapped or special addresses.
  return false;
}
const packageIdPattern = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/;
async function fdroidApk(id) {
  if (typeof id !== 'string' || id.length > 255 || !packageIdPattern.test(id)) throw new ApiError(400, 'Identificador F-Droid inválido');
  const res = await fetch(`https://f-droid.org/api/v1/packages/${id}`, { signal: AbortSignal.timeout(15000), redirect: 'error' });
  if (res.status === 404) throw new ApiError(404, 'Aplicación F-Droid no encontrada');
  if (!res.ok) throw new ApiError(502, 'Metadatos F-Droid no disponibles');
  let data; try { data = await res.json(); } catch { throw new ApiError(502, 'Metadatos F-Droid inválidos'); }
  const code = data?.suggestedVersionCode;
  if (data?.packageName !== id || !Number.isSafeInteger(code) || code <= 0 || !Array.isArray(data.packages) || !data.packages.some(item => item?.versionCode === code)) throw new ApiError(502, 'Versión recomendada F-Droid inválida');
  return `https://f-droid.org/repo/${id}_${code}.apk`;
}
async function downloadApk(raw) {
  let url; try { url = new URL(raw); } catch { throw new ApiError(400, 'URL inválida'); }
  if (url.protocol !== 'https:' || url.hostname !== 'f-droid.org' || url.port || url.username || url.password || !/^\/repo\/[A-Za-z0-9._+-]+\.apk$/.test(url.pathname) || url.search || url.hash) throw new ApiError(400, 'Solo se permiten APK directos de https://f-droid.org/repo/');
  const addresses = await dns.lookup(url.hostname, { all: true, family: 4 });
  if (!addresses.length || addresses.some(a => !publicIp(a.address))) throw new ApiError(502, 'DNS no permitido');
  return new Promise((resolve, reject) => {
    let request, settled = false;
    const finish = (error, data) => {
      if (settled) return;
      settled = true; clearTimeout(deadline);
      if (error) { request?.destroy(); reject(error); } else resolve(data);
    };
    const deadline = setTimeout(() => finish(new Error('Download timeout')), 120000);
    try {
      request = https.get(url, { lookup: (_host, _options, cb) => cb(null, addresses[0].address, 4), timeout: 30000, headers: { 'accept-encoding': 'identity' } }, res => {
        if (res.statusCode !== 200 || Number(res.headers['content-length'] || 0) > MAX_APK || (res.headers['content-encoding'] && res.headers['content-encoding'] !== 'identity')) { finish(new ApiError(502, 'Descarga rechazada')); return; }
        let size = 0; const chunks = []; res.on('data', chunk => { size += chunk.length; if (size > MAX_APK) finish(new ApiError(413, 'APK excede 50 MiB')); else chunks.push(chunk); });
        res.on('end', () => { const data = Buffer.concat(chunks); if (data.length < 4 || data.readUInt32LE(0) !== 0x04034b50) finish(new ApiError(400, 'El archivo no parece un APK ZIP')); else finish(null, data); });
        res.on('error', finish); res.on('aborted', () => finish(new Error('Download aborted')));
      });
      request.on('timeout', () => finish(new Error('Download timeout'))); request.on('error', finish);
    } catch (error) { finish(error); }
  });
}
export async function saveApk(req) {
  origin(req); limit('save', 5); const state = await requireConfigured(); const input = await body(req);
  if (typeof input.url !== 'string' || input.url.length > 2048) throw new ApiError(400, 'URL requerida');
  const match = /^https:\/\/f-droid\.org\/repo\/([A-Za-z0-9_.]+)_([1-9][0-9]*)\.apk$/.exec(input.url);
  if (!match || !packageIdPattern.test(match[1]) || match[1].length > 255) throw new ApiError(400, 'URL F-Droid inválida');
  if (process.env.BACKEND_DEMO === 'true') return { demo: true, saved: false, message: 'Modo demo: no se descargó ni subió ningún archivo' };
  if (saving) throw new ApiError(429, 'Ya hay una descarga en curso');
  saving = true;
  try {
  const url = await fdroidApk(match[1]);
  if (url !== input.url) throw new ApiError(400, 'La URL no corresponde a la versión recomendada de F-Droid');
  const access = await accessToken(state); const data = await downloadApk(url);
  const name = new URL(url).pathname.split('/').pop(); const boundary = `backend_${randomBytes(16).toString('hex')}`;
  const payload = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name })}\r\n--${boundary}\r\nContent-Type: application/vnd.android.package-archive\r\n\r\n`), data, Buffer.from(`\r\n--${boundary}--\r\n`)]);
  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size', { method: 'POST', headers: { Authorization: `Bearer ${access}`, 'Content-Type': `multipart/related; boundary=${boundary}` }, body: payload, signal: AbortSignal.timeout(120000), redirect: 'error' });
  if (!res.ok) throw new ApiError(502, 'Falló la subida a Google Drive'); const result = await res.json(); return { demo: false, saved: true, file: result };
  } finally { saving = false; }
}
const imageUrl = value => { try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u.href : undefined; } catch { return undefined; } };
const formatSize = bytes => { const n = Number(bytes); return Number.isFinite(n) && n > 0 ? `${Math.max(1, Math.round(n / 1048576))} MB` : undefined; };
async function searchFdroid(query) {
  const url = new URL('https://search.f-droid.org/api/search_apps'); url.searchParams.set('q', query);
  const res = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' }); if (!res.ok) throw new ApiError(502, 'Catálogo F-Droid no disponible');
  let data; try { data = await res.json(); } catch { throw new ApiError(502, 'Respuesta de catálogo inválida'); }
  if (!Array.isArray(data?.apps)) throw new ApiError(502, 'Respuesta de catálogo inválida');
  const apps = data.apps.filter(x => typeof x?.name === 'string' && typeof x?.url === 'string' && /^https:\/\/f-droid\.org\/en\/packages\/[A-Za-z0-9._]+\/?$/.test(x.url)).slice(0, 20);
  return Promise.all(apps.map(async x => {
    const id = new URL(x.url).pathname.split('/').filter(Boolean).pop();
    let downloadUrl = null;
    try { downloadUrl = await fdroidApk(id); } catch { /* Unavailable metadata means no actionable URL. */ }
    return { id, name: x.name, description: typeof x.summary === 'string' ? x.summary : '', downloadUrl, ...(imageUrl(x.icon) && { iconUrl: imageUrl(x.icon) }) };
  }));
}
async function searchAptoide(query) {
  // Aptoide's public search API; URLs from results are deliberately not trusted for uploads.
  const url = new URL(`https://ws75.aptoide.com/api/7/apps/search/query=${encodeURIComponent(query)}/limit=20`);
  const res = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' }); if (!res.ok) throw new ApiError(502, 'Catálogo Aptoide no disponible');
  let data; try { data = await res.json(); } catch { throw new ApiError(502, 'Respuesta de catálogo inválida'); }
  const list = data?.datalist?.list; if (!Array.isArray(list)) throw new ApiError(502, 'Respuesta de catálogo inválida');
  return list.slice(0, 20).filter(x => typeof x?.package === 'string' && typeof x?.name === 'string').map(x => ({
    id: x.package, name: x.name, description: '', downloadUrl: null,
    ...(imageUrl(x.icon) && { iconUrl: imageUrl(x.icon) }),
    ...(imageUrl(x.graphic) && { graphicUrl: imageUrl(x.graphic) }),
    ...(typeof x.developer?.name === 'string' && { developer: x.developer.name }),
    ...(typeof x.file?.vername === 'string' && { version: x.file.vername }),
    ...(formatSize(x.size) && { size: formatSize(x.size) }),
  }));
}
export async function catalog(req) {
  limit('catalog', 60);
  const params = new URL(req.url).searchParams; const source = params.get('source');
  let query = params.get('q')?.trim() || '';
  // Without an explicit source the catalog merges every working provider and lists featured apps for an empty query.
  if (!source && !query) query = 'app';
  if (query.length < 2 || query.length > 100) throw new ApiError(400, 'q debe contener entre 2 y 100 caracteres');
  if (process.env.BACKEND_DEMO === 'true') return { demo: true, source: 'demo', items: [{ id: 'org.example.demo', name: 'Ejemplo demo', description: 'Datos ficticios; no descargable', downloadUrl: null }] };
  if (!source) {
    const results = await Promise.allSettled([searchFdroid(query), searchAptoide(query)]);
    if (results.every(r => r.status === 'rejected')) throw new ApiError(502, 'Catálogo no disponible');
    const seen = new Set(); const items = [];
    for (const r of results) if (r.status === 'fulfilled') for (const item of r.value) if (!seen.has(item.id)) { seen.add(item.id); items.push(item); }
    return { demo: false, source: 'all', items: items.slice(0, 40) };
  }
  if (source === 'fdroid') return { demo: false, source: 'fdroid', items: await searchFdroid(query) };
  if (source === 'apkcube') return searchApkCube(query);
  if (source !== 'aptoide') throw new ApiError(400, 'Fuente no soportada');
  return { demo: false, source: 'aptoide', items: await searchAptoide(query) };
}
export function handle(fn) { return async req => { try { const result = await fn(req); return result instanceof Response ? result : Response.json(result, { headers: { 'Cache-Control': 'no-store' } }); } catch (error) { const status = error instanceof ApiError ? error.status : 500; return Response.json({ error: status === 500 ? 'Error interno' : error.message }, { status, headers: { 'Cache-Control': 'no-store' } }); } }; }
