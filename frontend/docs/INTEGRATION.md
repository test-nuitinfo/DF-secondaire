# Guide d'intégration des travaux de l'équipe

Le frontend est **complet et autonome**. Les ressources de l'équipe se branchent
sur des points d'intégration prévus, **sans reconstruire l'application**.

## Aida — modèles et animations 3D

| Étape | Fichier |
|---|---|
| Déposer les `.glb` | `public/models/` |
| Déclarer le modèle (`src`, animation, échelle, caméra) | `src/three/modelRegistry.js` |
| (Optionnel) lier le modèle à la traversée | `onUpdate(root, sceneState, THREE)` dans le registre |

Emplacements déjà en place : `crossing` (vue principale de la traversée),
`hero` (accueil), `profile` (coupe du tunnel). Tant que `src` est `null`, les
animations CSS provisoires (`src/three/fallbacks/`) s'affichent. Repli CSS
automatique si WebGL est absent ou si le chargement échoue. Détails : `src/three/README.md`.

## Fatu — logo, icônes, couleurs, maquettes

> Le dossier `design/` appartient à Fatu : le frontend ne le modifie jamais, il **importe** ses fichiers.

| Élément | Où le brancher |
|---|---|
| Couleurs, typographies, rayons | `src/styles/tokens.css` (variables `--brand-*`, `--font-*`, `--radius-*`) |
| Thème sombre (tunnel) / clair | `src/styles/themes.css` |
| Logo | `src/components/Logo.jsx` → `LOGO_SRC` |
| Icônes | `src/components/Icon.jsx` → `ICON_FILES.nom = import('…svg')` ou tracés `ICON_PATHS` |
| Icônes PWA (192/512 px) | `public/icons/` + `public/manifest.webmanifest` |
| Polices | Fichiers `.woff2` locaux dans `public/fonts/` + `@font-face` dans `tokens.css` (**pas de Google Fonts/CDN** : hors ligne) |

Aucun composant n'utilise de couleur en dur : changer les tokens suffit pour re-thémer toute l'application.

## Sidi Ahmed — API Spring Boot
Voir `docs/API_CONTRACT.md`. Bascule : `VITE_API_MODE=real` dans `.env.local`.

## Éléments provisoires à remplacer
- Logo SVG et icône PWA (`Logo.jsx`, `public/icons/*`)
- Jeu d'icônes inline (`Icon.jsx`)
- Palette (`tokens.css`)
- Animations CSS/SVG (`src/three/fallbacks/*`, badge « CSS · 3D bientôt »)
- Serveur fictif (`src/api/mock/*`) — conservé pour la démo et les tests
