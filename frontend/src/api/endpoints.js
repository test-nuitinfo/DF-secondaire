/**
 * endpoints.js — contrat d'API attendu côté backend (Sidi Ahmed).
 * Toutes les routes sont relatives à VITE_API_BASE_URL (défaut "/api").
 * Voir docs/API_CONTRACT.md pour les formats JSON détaillés.
 *
 * Lectures (GET)  → appel direct + mise en cache IndexedDB (repli hors ligne)
 * Écritures       → TOUJOURS via l'outbox (offline/outbox.js) : Idempotency-Key UUID
 */
import { api } from './client.js';
import { STORES, dbGet, dbPut } from '../offline/db.js';
import { enqueue } from '../offline/outbox.js';

export const ROUTES = {
  HEALTH: '/health',
  JOURNEY_INFO: '/journey/info',
  QUIZ_QUESTIONS: '/quiz/questions',
  QUIZ_SCORES: '/quiz/scores',
  JOURNEY_EVENTS: '/journey/events',
  FAMILY_PAUSES: '/family/pauses',
};

/** GET /api/health — sonde de connexion (délai 2 s). */
export const checkHealth = () => api.get(ROUTES.HEALTH, { timeoutMs: 2000 });

/**
 * GET avec cache : renvoie la réponse fraîche si possible, sinon la dernière
 * réponse connue (IndexedDB), sinon `fallback`.
 * @returns {Promise<{data:any, source:'network'|'cache'|'fallback'}>}
 */
export async function cachedGet(path, { fallback } = {}) {
  try {
    const data = await api.get(path);
    await dbPut(STORES.CACHE, { data, savedAt: Date.now() }, path).catch(() => {});
    return { data, source: 'network' };
  } catch (err) {
    const cached = await dbGet(STORES.CACHE, path).catch(() => null);
    if (cached) return { data: cached.data, source: 'cache', error: err };
    if (fallback !== undefined) return { data: fallback, source: 'fallback', error: err };
    throw err;
  }
}

export const fetchJourneyInfo = (opts) => cachedGet(ROUTES.JOURNEY_INFO, opts);
export const fetchQuizQuestions = (opts) => cachedGet(ROUTES.QUIZ_QUESTIONS, opts);

/* -------- Écritures (passent par la file d'attente hors ligne) -------- */
export const submitQuizScore = (payload) =>
  enqueue({ method: 'POST', path: ROUTES.QUIZ_SCORES, body: payload, label: 'quiz.score' });

export const submitJourneyEvent = (payload) =>
  enqueue({ method: 'POST', path: ROUTES.JOURNEY_EVENTS, body: payload, label: 'journey.event' });

export const submitFamilyPause = (payload) =>
  enqueue({ method: 'POST', path: ROUTES.FAMILY_PAUSES, body: payload, label: 'family.pause' });
