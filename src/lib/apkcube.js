import { ApiError } from './backend.js';
import { mapCategory } from './catalog-categories.js';

// Server-only: never import this module from client code. Calls cost one credit.
export async function searchApkCube(query) {
  if (typeof query !== 'string' || query.trim().length < 2 || query.trim().length > 100) {
    throw new ApiError(400, 'q debe contener entre 2 y 100 caracteres');
  }
  const key = process.env.APKCUBE_API_KEY;
  if (!key || !/^akc_[\x21-\x7e]+$/.test(key)) {
    throw new ApiError(503, 'APKCube no configurado');
  }

  const url = new URL('https://apkcube.com/api/v1/apps');
  url.searchParams.set('q', query.trim());
  let response;
  try {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(25000),
      redirect: 'error',
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(502, 'Catálogo APKCube no disponible');
  }
  if (!response.ok) {
    if (response.status === 429) throw new ApiError(429, 'Límite de APKCube alcanzado');
    throw new ApiError(502, 'Catálogo APKCube no disponible');
  }

  let data;
  try {
    const reader = response.body.getReader();
    const chunks = []; let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 1024 * 1024) { await reader.cancel(); throw new Error('Response too large'); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ApiError(502, 'Respuesta de APKCube inválida');
  }
  if (!Array.isArray(data?.items)) throw new ApiError(502, 'Respuesta de APKCube inválida');
  const items = data.items.slice(0, 20).filter(item =>
    typeof item?.packageName === 'string' && typeof item?.name === 'string'
  ).map(item => ({ id: item.packageName, name: item.name, description: '', category: mapCategory(item.categories || item.category), downloadUrl: null }));
  return { demo: false, source: 'apkcube', items };
}
