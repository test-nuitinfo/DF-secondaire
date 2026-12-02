/**
 * client.js — client HTTP unique de l'application.
 *  - délai d'attente (2 s par défaut) via AbortController
 *  - erreurs typées : ApiError.kind = "timeout" | "network" | "http" | "parse"
 *  - Idempotency-Key UUID ajouté automatiquement à chaque POST/PUT/PATCH/DELETE
 *  - bascule transparente vers le serveur fictif (mock) tant que le backend
 *    Spring Boot n'est pas disponible (VITE_API_MODE=mock)
 */
import { API_CONFIG } from './config.js';
import { uuidv4 } from '../offline/uuid.js';
import { mockFetch } from './mock/mockServer.js';

export class ApiError extends Error {
  constructor(kind, message, { status = null, data = null, cause } = {}) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.data = data;
    if (cause) this.cause = cause;
  }
  get isOfflineLike() {
    return this.kind === 'network' || this.kind === 'timeout';
  }
}

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
let currentConfig = { ...API_CONFIG };

/** Permet de changer la config à chaud (tests, panneau développeur). */
export function configureApi(patch) {
  currentConfig = { ...currentConfig, ...patch };
  return currentConfig;
}
export const getApiConfig = () => ({ ...currentConfig });

/**
 * @param {string} method
 * @param {string} path      ex. "/health" (préfixé par baseUrl)
 * @param {object} [opts]
 * @param {any}    [opts.body]
 * @param {string} [opts.idempotencyKey]  imposé par l'outbox pour les renvois
 * @param {number} [opts.timeoutMs]
 * @param {AbortSignal} [opts.signal]
 * @param {object} [opts.headers]
 */
export async function request(method, path, opts = {}) {
  const m = method.toUpperCase();
  const { body, signal, timeoutMs = currentConfig.timeoutMs } = opts;
  const headers = { Accept: 'application/json', ...opts.headers };
  if (body !== undefined && body !== null) headers['Content-Type'] = 'application/json';
  if (WRITE_METHODS.has(m)) headers['Idempotency-Key'] = opts.idempotencyKey || uuidv4();

  const url = `${currentConfig.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const controller = new AbortController();
  const onAbort = () => controller.abort(signal.reason);
  signal?.addEventListener('abort', onAbort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const init = {
    method: m,
    headers,
    body: body !== undefined && body !== null ? JSON.stringify(body) : undefined,
    signal: controller.signal,
  };

  let res;
  try {
    res = currentConfig.mode === 'mock' ? await mockFetch(url, init) : await fetch(url, init);
  } catch (err) {
    if (timedOut) throw new ApiError('timeout', `Délai dépassé (${timeoutMs} ms) : ${m} ${path}`, { cause: err });
    if (signal?.aborted) throw err;
    throw new ApiError('network', `Réseau indisponible : ${m} ${path}`, { cause: err });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (err) {
      if (res.ok) throw new ApiError('parse', `Réponse illisible : ${m} ${path}`, { status: res.status, cause: err });
      data = text;
    }
  }
  if (!res.ok) {
    const msg = (data && typeof data === 'object' && (data.message || data.error)) || `HTTP ${res.status}`;
    throw new ApiError('http', msg, { status: res.status, data });
  }
  return data;
}

export const api = {
  get: (path, opts) => request('GET', path, opts),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  put: (path, body, opts) => request('PUT', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
  delete: (path, opts) => request('DELETE', path, opts),
};
