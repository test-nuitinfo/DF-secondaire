/**
 * journey.js — modèle (pur, sans React) de la traversée Folkestone → Coquelles.
 * La position est exprimée par `progress` ∈ [0, 1].
 */
export const ROUTE_KM = 53.5; // terminal à terminal (dont 50,45 km de tunnel)
export const TUNNEL = { start: 0.03, end: 0.973 };
export const UNDERSEA = { start: 0.09, end: 0.80 };
export const BORDER_AT = 0.45;
export const MAX_SPEED_KMH = 140;

export const DURATIONS = {
  real: 35 * 60, // secondes
  demo: 180,
  fast: 60,
};

/** Phases successives (la dernière dont `from` ≤ progress l'emporte) */
export const PHASES = [
  { id: 'boarding', from: 0 },
  { id: 'entry', from: TUNNEL.start },
  { id: 'undersea', from: UNDERSEA.start },
  { id: 'border', from: BORDER_AT },
  { id: 'undersea', from: BORDER_AT + 0.025 },
  { id: 'approach', from: UNDERSEA.end },
  { id: 'exit', from: TUNNEL.end },
  { id: 'arrived', from: 1 },
];

/** Événements déclenchés une seule fois au franchissement de `at` */
export const EVENTS = [
  { id: 'tunnel_entry', type: 'tunnel_entry', at: TUNNEL.start, level: 'info', icon: 'tunnel' },
  { id: 'undersea', type: 'undersea', at: UNDERSEA.start, level: 'info', icon: 'wave' },
  { id: 'turbulence_1', type: 'turbulence', at: 0.30, duration: 0.035, intensity: 'light', level: 'warning', icon: 'alert' },
  { id: 'border', type: 'border', at: BORDER_AT, level: 'success', icon: 'flag' },
  { id: 'pause_suggest', type: 'pause_suggest', at: 0.58, level: 'info', icon: 'pause' },
  { id: 'turbulence_2', type: 'turbulence', at: 0.70, duration: 0.03, intensity: 'strong', level: 'warning', icon: 'alert' },
  { id: 'tunnel_exit', type: 'tunnel_exit', at: TUNNEL.end, level: 'info', icon: 'sun' },
  { id: 'arrival', type: 'arrival', at: 1, level: 'success', icon: 'flag' },
];

/** Qualité réseau simulée selon la position (utilisée en mode mock) */
export const NETWORK_ZONES = [
  { from: 0, zone: 'good' },
  { from: TUNNEL.start, zone: 'unstable' },
  { from: 0.12, zone: 'offline' },
  { from: 0.50, zone: 'unstable' },
  { from: 0.53, zone: 'offline' },
  { from: 0.78, zone: 'unstable' },
  { from: TUNNEL.end, zone: 'good' },
];

/** Profil de profondeur (m sous le niveau de la mer), interpolé linéairement */
const DEPTH_PROFILE = [
  [0, 0], [TUNNEL.start, 0], [UNDERSEA.start, 40], [0.3, 58], [0.55, 75], [0.7, 62], [UNDERSEA.end, 40], [TUNNEL.end, 0], [1, 0],
];

/** Anecdotes affichées pendant le trajet (bilingues) */
export const FACTS = [
  { from: 0, fr: 'Le terminal de Folkestone accueille les véhicules qui embarquent sur Le Shuttle.', en: 'Folkestone terminal welcomes vehicles boarding Le Shuttle.' },
  { from: TUNNEL.start, fr: 'Le tunnel compte trois galeries : deux ferroviaires et une de service.', en: 'The tunnel has three bores: two rail tunnels and one service tunnel.' },
  { from: UNDERSEA.start, fr: '37,9 km sous la mer : la plus longue section sous-marine au monde !', en: '37.9 km under the sea: the longest undersea section in the world!' },
  { from: 0.3, fr: 'Le tunnel a été creusé dans la craie bleue, une roche imperméable.', en: 'The tunnel was bored through chalk marl, a waterproof rock.' },
  { from: BORDER_AT, fr: 'Le 1er décembre 1990, les équipes française et britannique se sont rejointes ici, sous la mer.', en: 'On 1 December 1990, the French and British teams met here, under the sea.' },
  { from: 0.6, fr: 'Des rameaux relient les tunnels au tunnel de service tous les 375 m.', en: 'Cross-passages link the tunnels to the service tunnel every 375 m.' },
  { from: UNDERSEA.end, fr: 'Pensez à avancer vos montres : la France a une heure d’avance !', en: 'Remember to set your watch forward: France is one hour ahead!' },
  { from: TUNNEL.end, fr: 'En France, on roule à droite. Bonne route !', en: 'In France, drive on the right. Safe travels!' },
];

const clamp01 = (p) => Math.min(1, Math.max(0, Number.isFinite(p) ? p : 0));
const lastFrom = (list, p) => list.reduce((acc, item) => (item.from <= p ? item : acc), list[0]);

export const phaseAt = (p) => (clamp01(p) >= 1 ? 'arrived' : lastFrom(PHASES.slice(0, -1), clamp01(p)).id);
export const networkZoneAt = (p) => lastFrom(NETWORK_ZONES, clamp01(p)).zone;
export const factAt = (p) => lastFrom(FACTS, clamp01(p));
export const isInTunnel = (p) => clamp01(p) >= TUNNEL.start && clamp01(p) < TUNNEL.end;
export const sideAt = (p) => (clamp01(p) < BORDER_AT ? 'uk' : 'fr');
export const kmAt = (p) => Math.round(clamp01(p) * ROUTE_KM * 10) / 10;

export function depthAt(p) {
  const x = clamp01(p);
  for (let i = 1; i < DEPTH_PROFILE.length; i++) {
    const [x1, y1] = DEPTH_PROFILE[i];
    const [x0, y0] = DEPTH_PROFILE[i - 1];
    if (x <= x1) return Math.round(y0 + ((x - x0) / (x1 - x0 || 1)) * (y1 - y0));
  }
  return 0;
}

/** Vitesse : accélération au départ, freinage à l'arrivée */
export function speedAt(p, running = true) {
  const x = clamp01(p);
  if (!running || x <= 0 || x >= 1) return 0;
  const ramp = Math.min(1, x / 0.04, (1 - x) / 0.04);
  return Math.round(MAX_SPEED_KMH * Math.max(0.15, ramp));
}

/** Remous actif à cette position ? → { intensity } | null */
export function turbulenceAt(p) {
  const x = clamp01(p);
  const ev = EVENTS.find((e) => e.type === 'turbulence' && x >= e.at && x < e.at + e.duration);
  return ev ? { id: ev.id, intensity: ev.intensity } : null;
}

/** Événements franchis entre `from` (exclu) et `to` (inclus) et pas encore déclenchés */
export function eventsBetween(from, to, alreadyFired = []) {
  const fired = new Set(alreadyFired);
  return EVENTS.filter((e) => e.at > from - 1e-9 && e.at <= to && !fired.has(e.id) && !(from === 0 && e.at === 0 && to === 0));
}

export function remainingSeconds(p, durationS) {
  return Math.max(0, Math.round((1 - clamp01(p)) * durationS));
}

export function formatDuration(totalS) {
  const s = Math.max(0, Math.round(totalS));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
