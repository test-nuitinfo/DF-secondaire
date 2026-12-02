# src/three/ — intégration des animations 3D (Aida)

Ce dossier contient l'**architecture** d'intégration 3D, pas les modèles définitifs
(qui seront fournis par Aida).

| Fichier | Rôle |
|---|---|
| `modelRegistry.js` | **Seul fichier à modifier** : déclare chaque emplacement 3D (`crossing`, `hero`, `profile`) et son fichier `.glb`. |
| `ModelSlot.jsx` | Composant réutilisable `<ModelSlot name="crossing" sceneState={…} />`. Affiche le `.glb` si déclaré + WebGL disponible, sinon l'animation CSS de repli. |
| `ModelViewer.jsx` | Rendu three.js (GLTFLoader, AnimationMixer, resize, nettoyage). Chargé en *lazy* : three.js n'est téléchargé que si un modèle existe. |
| `fallbacks/` | Animations CSS/SVG **provisoires** (fenêtre de navette, coupe du tunnel). |
| `webgl.js` | Détection WebGL. |

## Intégrer un modèle d'Aida (2 minutes)

1. Copier le fichier dans `frontend/public/models/shuttle.glb`.
2. Dans `modelRegistry.js` : `crossing: { src: 'models/shuttle.glb', animation: 'Run', … }`.
3. (Optionnel) Synchroniser le modèle avec le voyage :
   ```js
   onUpdate(root, s, THREE) {
     root.position.x = THREE.MathUtils.lerp(-5, 5, s.progress);
   }
   ```
   `s` = `{ progress, phase, inTunnel, turbulence, running, speedKmh, depth }`.

Les fichiers de `public/models/` sont précachés automatiquement par le Service Worker
(disponibles hors connexion après la première visite). Penser à compresser les `.glb`
(Draco/Meshopt) pour garder un premier chargement léger.
