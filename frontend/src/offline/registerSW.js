/**
 * Enregistrement du Service Worker (uniquement en production / preview :
 * en dev, Vite + HMR et un SW font mauvais ménage).
 * onUpdate est appelé quand une nouvelle version est prête.
 */
export function registerServiceWorker({ onReady, onUpdate } = {}) {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  const register = async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      if (reg.waiting) onUpdate?.(reg);
      reg.addEventListener('updatefound', () => {
        const sw = reg.installing;
        sw?.addEventListener('statechange', () => {
          if (sw.state === 'installed') {
            if (navigator.serviceWorker.controller) onUpdate?.(reg);
            else onReady?.(reg);
          }
        });
      });
      // Recharger uniquement lors d'une MISE À JOUR (pas au tout premier install,
      // où clients.claim() déclenche aussi controllerchange)
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloaded) return;
        reloaded = true;
        window.location.reload();
      });
    } catch (err) {
      console.warn('[sw] enregistrement impossible', err);
    }
  };
  // L'événement "load" a souvent déjà eu lieu quand React monte l'application
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

export function applyUpdate(reg) {
  reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });
}

/** Demande un Background Sync si le navigateur le supporte (Chrome/Android). */
export async function requestBackgroundSync() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    await reg?.sync?.register('flush-outbox');
  } catch {
    /* non supporté : l'auto-sync de l'app prend le relais */
  }
}
