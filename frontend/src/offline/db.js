/**
 * db.js — petite surcouche Promise autour d'IndexedDB (sans dépendance).
 * Stores :
 *  - outbox       : actions POST/PUT en attente d'envoi (clé = idempotencyKey)
 *  - kv           : paramètres, état de la traversée, etc. (clé libre)
 *  - quizResults  : historique des parties de quiz (clé = id)
 *  - apiCache     : dernières réponses GET (questions du quiz, infos…)
 * Si IndexedDB est indisponible (navigation privée stricte…), repli mémoire.
 */
export const DB_NAME = 'mission-manche';
export const DB_VERSION = 1;
export const STORES = { OUTBOX: 'outbox', KV: 'kv', QUIZ: 'quizResults', CACHE: 'apiCache' };

let dbPromise = null;
const memory = new Map(Object.values(STORES).map((s) => [s, new Map()]));
let useMemory = false;

function promisify(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function openDb() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    useMemory = true;
    return (dbPromise = Promise.resolve(null));
  }
  dbPromise = new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.OUTBOX)) {
        const s = db.createObjectStore(STORES.OUTBOX, { keyPath: 'idempotencyKey' });
        s.createIndex('createdAt', 'createdAt');
      }
      if (!db.objectStoreNames.contains(STORES.KV)) db.createObjectStore(STORES.KV);
      if (!db.objectStoreNames.contains(STORES.QUIZ)) {
        const s = db.createObjectStore(STORES.QUIZ, { keyPath: 'id' });
        s.createIndex('playedAt', 'playedAt');
      }
      if (!db.objectStoreNames.contains(STORES.CACHE)) db.createObjectStore(STORES.CACHE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      console.warn('[db] IndexedDB indisponible, repli en mémoire', req.error);
      useMemory = true;
      resolve(null);
    };
    req.onblocked = () => console.warn('[db] ouverture bloquée par un autre onglet');
  });
  return dbPromise;
}

async function withStore(storeName, mode, fn) {
  const db = await openDb();
  if (useMemory || !db) return fn(null, memory.get(storeName));
  const tx = db.transaction(storeName, mode);
  const result = await fn(tx.objectStore(storeName), null);
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  return result;
}

const keyOf = (storeName, value) =>
  storeName === STORES.OUTBOX ? value.idempotencyKey : storeName === STORES.QUIZ ? value.id : undefined;

export function dbGet(storeName, key) {
  return withStore(storeName, 'readonly', (store, mem) => (mem ? mem.get(key) : promisify(store.get(key))));
}

export function dbPut(storeName, value, key) {
  return withStore(storeName, 'readwrite', (store, mem) => {
    if (mem) {
      mem.set(key ?? keyOf(storeName, value), structuredClone(value));
      return value;
    }
    return promisify(key === undefined ? store.put(value) : store.put(value, key));
  });
}

export function dbDelete(storeName, key) {
  return withStore(storeName, 'readwrite', (store, mem) => (mem ? mem.delete(key) : promisify(store.delete(key))));
}

export function dbGetAll(storeName) {
  return withStore(storeName, 'readonly', (store, mem) =>
    mem ? [...mem.values()].map((v) => structuredClone(v)) : promisify(store.getAll()),
  );
}

export function dbClear(storeName) {
  return withStore(storeName, 'readwrite', (store, mem) => (mem ? mem.clear() : promisify(store.clear())));
}

/* Raccourcis clé/valeur */
export const kv = {
  get: (key) => dbGet(STORES.KV, key),
  set: (key, value) => dbPut(STORES.KV, value, key),
  delete: (key) => dbDelete(STORES.KV, key),
};

/** Réservé aux tests */
export function __resetDbForTests() {
  dbPromise = null;
  useMemory = false;
  memory.forEach((m) => m.clear());
}
