/**
 * mockServer.js — faux backend en mémoire, même interface que fetch().
 * Reproduit le contrat d'API attendu (docs/API_CONTRACT.md) pour que le
 * frontend soit 100 % testable avant la livraison du backend Spring Boot.
 * Gère l'idempotence : une même Idempotency-Key renvoie la même réponse.
 */
import { PROFILES, effectiveProfile } from './networkSim.js';
import { QUESTIONS } from '../../game/questions.js';
import { JOURNEY_INFO } from './mockData.js';

const idempotencyStore = new Map();
const db = { scores: [], events: [], pauses: [] };

const json = (status, data, extraHeaders = {}) =>
  new Response(data === undefined ? '' : JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
  });

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
  });
}

function route(method, path, body) {
  const p = path.replace(/^.*\/api/, '').split('?')[0];
  if (method === 'GET' && p === '/health') return json(200, { status: 'UP', time: new Date().toISOString(), mock: true });
  if (method === 'GET' && p === '/journey/info') return json(200, JOURNEY_INFO);
  if (method === 'GET' && p === '/quiz/questions') return json(200, QUESTIONS);
  if (method === 'POST' && p === '/quiz/scores') {
    if (!body || !Array.isArray(body.players)) return json(400, { error: 'players[] requis' });
    const saved = { id: db.scores.length + 1, ...body, receivedAt: new Date().toISOString() };
    db.scores.push(saved);
    return json(201, saved);
  }
  if (method === 'POST' && p === '/journey/events') {
    if (!body?.type) return json(400, { error: 'type requis' });
    const saved = { id: db.events.length + 1, ...body };
    db.events.push(saved);
    return json(201, saved);
  }
  if (method === 'POST' && p === '/family/pauses') {
    const saved = { id: db.pauses.length + 1, ...body };
    db.pauses.push(saved);
    return json(201, saved);
  }
  return json(404, { error: `Route mock inconnue : ${method} ${p}` });
}

export async function mockFetch(url, init = {}) {
  const method = (init.method || 'GET').toUpperCase();
  const signal = init.signal;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    await wait(30, signal);
    throw new TypeError('Failed to fetch (offline)');
  }
  const profile = PROFILES[effectiveProfile()] || PROFILES.good;
  const latency = profile.minLatency + Math.random() * (profile.maxLatency - profile.minLatency);
  await wait(latency, signal);
  if (Math.random() < profile.failRate) throw new TypeError('Failed to fetch (simulated)');

  const key = init.headers?.['Idempotency-Key'];
  if (key && idempotencyStore.has(key)) {
    const { status, body } = idempotencyStore.get(key);
    return json(status, body, { 'Idempotent-Replayed': 'true' });
  }
  const body = init.body ? JSON.parse(init.body) : undefined;
  const res = route(method, url, body);
  if (key) idempotencyStore.set(key, { status: res.status, body: await res.clone().json().catch(() => null) });
  return res;
}

/** Inspection pour les tests / panneau développeur */
export const __mockDb = db;
export const __mockIdempotency = idempotencyStore;
