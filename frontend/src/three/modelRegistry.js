/**
 * modelRegistry.js — POINT D'INTÉGRATION DES MODÈLES 3D D'AIDA
 * =============================================================
 * Pour brancher un modèle :
 *   1. déposer le fichier dans  frontend/public/models/   (ex. shuttle.glb)
 *   2. renseigner `src: 'models/shuttle.glb'` ci-dessous
 *   3. (optionnel) nom de l'animation, échelle, caméra, et `onUpdate`
 *      pour relier le modèle à l'état de la traversée.
 * Tant que `src` vaut null, le composant affiche l'animation CSS provisoire
 * (`fallback`). Aucune autre modification de l'application n'est nécessaire.
 *
 * onUpdate(root, sceneState, THREE) est appelé à chaque image avec :
 *   sceneState = { progress, phase, inTunnel, turbulence, running, speedKmh, depth }
 */
export const MODELS = {
  /** Vue principale de la traversée (navette / tunnel) */
  crossing: {
    src: null, // ex. 'models/shuttle.glb'  ← Aida
    fallback: 'shuttle-window',
    animation: null, // ex. 'Run'
    scale: 1,
    position: [0, 0, 0],
    camera: { position: [4, 2, 6], fov: 45, lookAt: [0, 0.5, 0] },
    autoRotate: false,
    onUpdate: null,
  },
  /** Illustration de la page d'accueil */
  hero: {
    src: null, // ex. 'models/tunnel-hero.glb'  ← Aida
    fallback: 'cross-section',
    animation: null,
    scale: 1,
    position: [0, 0, 0],
    camera: { position: [0, 2, 8], fov: 40, lookAt: [0, 0, 0] },
    autoRotate: true,
    onUpdate: null,
  },
  /** Profil du tunnel (coupe) affiché pendant la traversée */
  profile: {
    src: null,
    fallback: 'cross-section',
    animation: null,
    scale: 1,
    position: [0, 0, 0],
    camera: { position: [0, 3, 10], fov: 40, lookAt: [0, 0, 0] },
    autoRotate: false,
    onUpdate: null,
  },
};

export function getModel(name) {
  const m = MODELS[name];
  if (!m) throw new Error(`[three] modèle inconnu : ${name}`);
  return m;
}

export const hasModel = (name) => Boolean(MODELS[name]?.src);
