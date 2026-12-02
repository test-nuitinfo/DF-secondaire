/* eslint-disable no-restricted-globals */
/**
 * Service Worker — Mission sous la Manche
 * Ce fichier est une SOURCE : au build, le plugin Vite (vite.config.js)
 * injecte la liste des fichiers à précacher et produit dist/sw.js.
 *
 * Stratégies :
 *  - Fichiers de l'application (précachés)      → cache d'abord (offline garanti)
 *  - Navigation (HTML)                           → réseau puis repli index.html en cache
 *  - /api/*                                      → jamais mis en cache ici
 *                                                  (géré par IndexedDB + outbox côté app)
 *  - Autres GET même origine (ex. futurs .glb)   → cache puis mise à jour en arrière-plan
 */
const VERSION = '__SW_VERSION__';
const PRECACHE = `manche-precache-${VERSION}`;
const RUNTIME = 'manche-runtime';
const PRECACHE_URLS = self.__PRECACHE_MANIFEST__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PRECACHE).then((cache) => cache.addAll(PRECACHE_URLS.map((u) => new Request(u, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('manche-precache-') && k !== PRECACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 3000);
          const res = await fetch(request, { signal: ctrl.signal });
          clearTimeout(t);
          return res;
        } catch {
          const cache = await caches.open(PRECACHE);
          return (await cache.match('index.html', { ignoreVary: true })) || (await cache.match('./', { ignoreVary: true })) || Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request, { ignoreSearch: true, ignoreVary: true });
      if (cached) return cached;
      try {
        const res = await fetch(request);
        if (res.ok && res.type === 'basic') {
          const cache = await caches.open(RUNTIME);
          cache.put(request, res.clone());
        }
        return res;
      } catch {
        return Response.error();
      }
    })(),
  );
});

/* Background Sync (si supporté) : demande aux pages de vider la file d'attente */
self.addEventListener('sync', (event) => {
  if (event.tag === 'flush-outbox') {
    event.waitUntil(
      self.clients.matchAll({ includeUncontrolled: true }).then((clients) =>
        clients.forEach((c) => c.postMessage({ type: 'FLUSH_OUTBOX' })),
      ),
    );
  }
});
