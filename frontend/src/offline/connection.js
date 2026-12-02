/**
 * connection.js — surveillance de la qualité de connexion.
 * Combine navigator.onLine + sondes GET /api/health (délai 2 s).
 *
 *  online   : les dernières sondes répondent vite (< SLOW_MS)
 *  unstable : au moins une sonde récente lente ou en échec
 *  offline  : navigateur hors ligne, ou 2 échecs consécutifs
 */
import { checkHealth } from '../api/endpoints.js';

export const STATUS = { ONLINE: 'online', UNSTABLE: 'unstable', OFFLINE: 'offline' };
export const SLOW_MS = 1000;
const WINDOW = 4;

export function computeStatus(samples, browserOnline = true) {
  if (!browserOnline) return STATUS.OFFLINE;
  if (samples.length === 0) return STATUS.ONLINE;
  const last = samples.slice(-WINDOW);
  const lastTwo = last.slice(-2);
  if (lastTwo.length === 2 && lastTwo.every((s) => !s.ok)) return STATUS.OFFLINE;
  if (last.length === 1 && !last[0].ok) return STATUS.UNSTABLE;
  if (last.some((s) => !s.ok || s.latency >= SLOW_MS)) return STATUS.UNSTABLE;
  return STATUS.ONLINE;
}

export function createConnectionMonitor({ intervalMs = 5000 } = {}) {
  const listeners = new Set();
  let samples = [];
  let timer = null;
  let state = { status: typeof navigator !== 'undefined' && !navigator.onLine ? STATUS.OFFLINE : STATUS.ONLINE, latency: null, lastCheck: null };

  const set = (patch) => {
    const prev = state.status;
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn(state, prev));
  };

  async function probe() {
    if (!navigator.onLine) {
      samples.push({ ok: false, latency: null });
    } else {
      const t0 = performance.now();
      try {
        await checkHealth();
        samples.push({ ok: true, latency: Math.round(performance.now() - t0) });
      } catch {
        samples.push({ ok: false, latency: null });
      }
    }
    samples = samples.slice(-WINDOW);
    const last = samples[samples.length - 1];
    set({ status: computeStatus(samples, navigator.onLine), latency: last.latency, lastCheck: Date.now() });
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    // On sonde plus souvent quand la connexion est dégradée
    const delay = state.status === STATUS.ONLINE ? intervalMs : Math.max(2500, intervalMs / 2);
    timer = setTimeout(probe, delay);
  }

  const onOnline = () => probe();
  const onOffline = () => { samples.push({ ok: false, latency: null }); set({ status: STATUS.OFFLINE, latency: null }); };

  return {
    start() {
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      probe();
    },
    stop() {
      clearTimeout(timer);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    },
    probeNow: probe,
    getState: () => state,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
