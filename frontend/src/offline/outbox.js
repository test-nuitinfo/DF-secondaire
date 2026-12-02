/**
 * outbox.js — file d'attente des actions hors ligne.
 *
 * Principe : toute écriture (POST/PUT) passe par enqueue(). L'action est
 * d'abord persistée dans IndexedDB avec un Idempotency-Key UUID généré UNE
 * SEULE FOIS, puis flush() tente l'envoi. Si le réseau manque, l'action reste
 * dans la file et est renvoyée — avec la MÊME clé — au retour de la connexion.
 * Le backend peut ainsi dédoublonner les renvois.
 *
 *  - Erreur réseau / délai dépassé / 408 / 429 / 5xx  → on garde, on réessaie plus tard
 *  - Autre 4xx                                          → action rejetée (status "failed")
 *  - 2xx                                                → supprimée de la file
 */
import { STORES, dbDelete, dbGetAll, dbPut } from './db.js';
import { uuidv4 } from './uuid.js';
import { request, ApiError } from '../api/client.js';

export const MAX_ATTEMPTS = 20;
const listeners = new Set();
let flushing = null;

function emit(detail) {
  listeners.forEach((fn) => {
    try { fn(detail); } catch (e) { console.error(e); }
  });
}

/** S'abonner aux changements de la file : fn({ type, pending, ... }) */
export function subscribeOutbox(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function listOutbox() {
  const items = await dbGetAll(STORES.OUTBOX);
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

export async function pendingCount() {
  return (await listOutbox()).filter((i) => i.status !== 'failed').length;
}

/**
 * Ajoute une action à la file et tente immédiatement l'envoi.
 * @returns {Promise<object>} l'entrée créée (contient idempotencyKey)
 */
export async function enqueue({ method, path, body, label }, { flushNow = true } = {}) {
  const m = String(method).toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(m)) throw new Error(`Méthode non supportée par l'outbox : ${m}`);
  const entry = {
    idempotencyKey: uuidv4(),
    method: m,
    path,
    body: body ?? null,
    label: label || `${m} ${path}`,
    createdAt: Date.now(),
    attempts: 0,
    lastError: null,
    status: 'pending',
  };
  await dbPut(STORES.OUTBOX, entry);
  emit({ type: 'enqueued', entry, pending: await pendingCount() });
  if (flushNow) flush().catch(() => {});
  return entry;
}

const isRetryable = (err) =>
  !(err instanceof ApiError) || err.kind !== 'http' || err.status === 408 || err.status === 429 || err.status >= 500;

/**
 * Envoie les actions en attente dans l'ordre. Un seul flush à la fois.
 * @returns {Promise<{sent:number, failed:number, remaining:number}>}
 */
export function flush() {
  if (flushing) return flushing;
  flushing = (async () => {
    let sent = 0;
    let failed = 0;
    const items = (await listOutbox()).filter((i) => i.status !== 'failed');
    for (const item of items) {
      try {
        await request(item.method, item.path, { body: item.body, idempotencyKey: item.idempotencyKey });
        await dbDelete(STORES.OUTBOX, item.idempotencyKey);
        sent++;
        emit({ type: 'sent', entry: item });
      } catch (err) {
        const updated = { ...item, attempts: item.attempts + 1, lastError: err.message, lastAttemptAt: Date.now() };
        if (!isRetryable(err) || updated.attempts >= MAX_ATTEMPTS) {
          updated.status = 'failed';
          failed++;
          await dbPut(STORES.OUTBOX, updated);
          emit({ type: 'failed', entry: updated });
          continue; // une action rejetée ne bloque pas les suivantes
        }
        await dbPut(STORES.OUTBOX, updated);
        break; // problème réseau : on garde l'ordre et on réessaiera plus tard
      }
    }
    const remaining = await pendingCount();
    emit({ type: 'flushed', sent, failed, pending: remaining });
    return { sent, failed, remaining };
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export async function retryFailed() {
  const items = await listOutbox();
  await Promise.all(items.filter((i) => i.status === 'failed').map((i) => dbPut(STORES.OUTBOX, { ...i, status: 'pending', attempts: 0 })));
  return flush();
}

export async function removeEntry(idempotencyKey) {
  await dbDelete(STORES.OUTBOX, idempotencyKey);
  emit({ type: 'removed', pending: await pendingCount() });
}

/**
 * Démarre la synchronisation automatique : à chaque retour réseau
 * + toutes les `intervalMs` tant qu'il reste des actions.
 */
export function startAutoSync({ intervalMs = 15000 } = {}) {
  const onOnline = () => flush().catch(() => {});
  window.addEventListener('online', onOnline);
  const timer = setInterval(async () => {
    if (navigator.onLine && (await pendingCount()) > 0) flush().catch(() => {});
  }, intervalMs);
  // Message du Service Worker (Background Sync éventuel)
  const onSwMessage = (e) => { if (e.data?.type === 'FLUSH_OUTBOX') onOnline(); };
  navigator.serviceWorker?.addEventListener?.('message', onSwMessage);
  onOnline();
  return () => {
    window.removeEventListener('online', onOnline);
    navigator.serviceWorker?.removeEventListener?.('message', onSwMessage);
    clearInterval(timer);
  };
}
