/**
 * networkSim.js — simulateur de réseau utilisé UNIQUEMENT en mode mock.
 * Permet de démontrer l'indicateur de connexion et la file d'attente
 * sans couper réellement le Wi-Fi :
 *  - override "auto"  : suit la zone du train (fournie par la traversée)
 *  - override "good" | "unstable" | "offline" : forcé depuis le panneau Réglages
 * Le vrai mode hors ligne (DevTools > Offline, mode avion) reste prioritaire.
 */
export const PROFILES = {
  good: { minLatency: 40, maxLatency: 160, failRate: 0 },
  unstable: { minLatency: 700, maxLatency: 2600, failRate: 0.35 },
  offline: { minLatency: 0, maxLatency: 0, failRate: 1 },
};

const state = { override: 'auto', zone: 'good' };
const listeners = new Set();

export const getNetworkSim = () => ({ ...state, effective: effectiveProfile() });
export function effectiveProfile() {
  return state.override === 'auto' ? state.zone : state.override;
}
export function setNetworkOverride(override) {
  state.override = override;
  listeners.forEach((fn) => fn(getNetworkSim()));
}
export function setNetworkZone(zone) {
  if (state.zone === zone) return;
  state.zone = zone;
  listeners.forEach((fn) => fn(getNetworkSim()));
}
export function subscribeNetworkSim(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
