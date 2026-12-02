# Mission sous la Manche — Frontend

Nuit de l'Info · Défi **Getlink Eurotunnel**. Compagnon de traversée Folkestone → Coquelles :
progression en direct, notifications, quiz familial bilingue, pause famille —
**fonctionne hors connexion** (PWA + Service Worker + IndexedDB).

Stack : React 19 · Vite · JavaScript · CSS natif · three.js (chargé seulement si un modèle 3D existe).
Aucun CDN : tout est servi localement et précaché.

## Démarrer

```bash
npm install
npm run dev        # http://localhost:5173 (mode mock par défaut)
npm test           # tests unitaires et d'intégration (Vitest)
npm run build && npm run preview   # http://localhost:4173 — Service Worker actif
```

## Tester le hors ligne
1. `npm run build && npm run preview`, ouvrir http://localhost:4173 une première fois.
2. DevTools › Network › **Offline** (ou mode avion), puis recharger : l'application s'affiche.
3. Jouer une partie de quiz : le score est mis en file d'attente (Réglages › File d'attente).
4. Repasser en ligne : la file est envoyée automatiquement, avec la **même Idempotency-Key**.

Sans couper le réseau, le mode mock simule aussi les zones sans réseau du tunnel
(Réglages › Réseau simulé). Astuce démo : Réglages › Vitesse › Rapide (1 min).

## Structure

```
frontend/
├─ public/            manifest, icônes (provisoires), models/ (← .glb d'Aida)
├─ docs/              API_CONTRACT.md (backend), INTEGRATION.md (Aida, Fatu, Sidi Ahmed)
├─ tests/             Vitest + Testing Library + fake-indexeddb
└─ src/
   ├─ api/            client.js (timeout 2 s, erreurs, Idempotency-Key), endpoints.js, mock/
   ├─ offline/        db.js (IndexedDB), outbox.js (file d'attente), connection.js,
   │                  service-worker.js (source du SW), registerSW.js, ConnectionProvider.jsx
   ├─ traversee/      journey.js (modèle), TraverseeProvider.jsx (moteur), pages Traversée + Pause
   ├─ i18n/           I18nProvider.jsx (FR/EN auto), locales/fr.js, locales/en.js
   ├─ components/     UI réutilisable, en-tête, notifications, réglages, accueil, routeur
   ├─ game/           quiz : questions.js, quizEngine.js (logique pure), composants
   ├─ three/          ModelSlot, ModelViewer (three.js lazy), modelRegistry.js, fallbacks CSS
   └─ styles/         tokens.css, themes.css, animations.css, global.css
```

## Variables d'environnement
Voir `.env.example` (`VITE_API_MODE`, `VITE_API_BASE_URL`, `VITE_BACKEND_URL`, `VITE_API_TIMEOUT`).
