# CLAUDE.md – Nuit de l'Info 2026 · Défi Getlink Eurotunnel « Mission sous la Manche »

Ce fichier explique tout le projet à Claude Code. Lis-le en entier avant toute modification.

## 1. Contexte

- Événement : Nuit de l'Info 2026, du jeudi 3 décembre 16h39 au lendemain matin.
- Le **sujet principal** de la Nuit n'est annoncé qu'au lancement (jeudi 16h39). Tant qu'il n'est pas connu, ne crée **aucune** table, aucun endpoint ni aucun écran métier : prépare seulement la base technique.
- Notre groupe relève en plus le **défi Getlink Eurotunnel**, thème « Résilience et expérience utilisateur ». Ce défi s'ajoute au projet principal ; ce n'est pas une application séparée.
- Le projet est déployé sur un serveur de l'établissement, sur un sous-domaine propre à l'équipe.

## 2. Le défi, tel qu'il est demandé par le jury

L'application « embarque » à bord du Shuttle. La traversée sous la Manche dure environ 35 minutes et la connexion peut être instable.

Il faut ajouter un mode **« Traversée sous la Manche »** : pendant quelques minutes, l'utilisateur doit pouvoir **continuer à utiliser l'application malgré une connexion coupée ou fortement dégradée**.

L'application doit réagir à ces 5 événements (tous obligatoires) :

| Événement | Réaction attendue |
| --- | --- |
| Remous sous la Manche | l'écran tremble légèrement |
| Passage dans le tunnel | passage en mode sombre |
| Contrôle britannique | l'interface passe en anglais |
| Retour côté français | retour au français |
| Pause en famille | l'app propose une activité **hors connexion** : quiz, mini-jeu, chasse au trésor ou défi bilingue |

Objectif : montrer que l'application reste **utile, compréhensible et agréable** dans des conditions imprévues, avec une expérience ludique pour les familles.

### Critères d'évaluation du jury (chaque choix doit en servir au moins un)

1. Originalité et aspect ludique
2. Qualité du mode hors connexion ou dégradé
3. Intérêt de l'activité proposée pour les familles
4. Clarté des messages affichés
5. Rapidité de compréhension par l'utilisateur
6. Intégration au projet principal

## 3. L'équipe et qui fait quoi

| Membre | Rôle | Dossiers dont il/elle est propriétaire |
| --- | --- | --- |
| **Sidi Ahmed** (chef du groupe, responsable du déploiement) | Backend Spring Boot, base PostgreSQL, déploiement HTTPS, revue et fusion des Pull Requests dans `main` | `backend/`, `docker-compose.yml`, `docs/api.md` |
| **Sadvi** | Frontend React (Vite, PWA) : mode hors ligne, mode Traversée, effets, quiz, intégration de la 3D et du design | `frontend/` (sauf les sous-dossiers ci-dessous) |
| **Aida** | Animations 3D : navette LeShuttle et tunnel dans Blender (export `.glb`), animations liées aux événements | `frontend/public/models/`, `frontend/src/three/` (avec Sadvi) |
| **Fatu** | Logo, icônes, palette claire et sombre, maquettes, rédaction des questions du quiz en FR et en EN | `design/`, `frontend/public/icons/`, `frontend/src/styles/tokens.css`, contenu de `frontend/src/game/questions.json` |

**Règle pour Claude Code** : la personne qui t'utilise est Sidi Ahmed, sauf indication contraire. Ne modifie pas le dossier d'un autre membre sans qu'on te le demande explicitement. Si une tâche touche le dossier de quelqu'un d'autre, propose le changement et dis à qui il faut le transmettre.

## 4. Structure du dépôt (à respecter strictement)

```text
nuit-info-manche/
├── CLAUDE.md
├── README.md
├── docker-compose.yml          PostgreSQL + backend
├── .gitignore
├── docs/
│   └── api.md                  contrat d'API (source de vérité)
├── design/                     sources de Fatu (logo, maquettes, palette)
├── backend/                    Spring Boot 3.5, Java 21, Maven
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/equipe/manche/
│       │   ├── MancheApplication.java
│       │   ├── config/         CorsConfig, IdempotencyFilter
│       │   ├── controller/     HealthController, ...
│       │   ├── service/
│       │   ├── repository/     ProcessedRequestRepository, ...
│       │   ├── model/          entités JPA (ProcessedRequest, ...)
│       │   └── dto/            objets échangés avec le front (records Java)
│       └── resources/
│           ├── application.yml
│           └── db/migration/   V1__init.sql, V2__..., V3__...
└── frontend/                   React + Vite + vite-plugin-pwa
    ├── public/
    │   ├── manifest.webmanifest
    │   ├── icons/              (Fatu)
    │   └── models/             (Aida, .glb)
    └── src/
        ├── api/                client.js (seul accès au réseau), outbox.js
        ├── offline/            sw.js, idb.js (IndexedDB)
        ├── traversee/          scenario.js, TraverseeContext.jsx
        ├── i18n/               fr.json, en.json
        ├── components/         StatusBanner, Toast, ProgressBar
        ├── game/               Quiz.jsx, questions.json
        ├── three/              scènes 3D
        └── styles/             tokens.css (Fatu), themes.css
```

Ne crée pas de nouveau dossier de premier niveau. Un nouveau fichier va dans le dossier qui correspond à son rôle ci-dessus.

## 5. Conventions communes

| Sujet | Règle |
| --- | --- |
| API | Toutes les routes sous `/api`, JSON en camelCase, dates ISO 8601 |
| Contrat d'API | Tout nouvel endpoint est d'abord décrit dans `docs/api.md` (méthode, URL, corps, réponses, exemple JSON), puis codé. Mets ce fichier à jour à chaque changement |
| Écritures | Chaque POST/PUT/PATCH/DELETE du front envoie l'en-tête `Idempotency-Key` (UUID généré côté client, conservé lors des renvois) |
| Noms | Composants React `PascalCase.jsx`, autres JS `camelCase.js`, classes Java PascalCase, tables et colonnes SQL en snake_case |
| Textes affichés | Jamais en dur dans un composant : une clé dans `fr.json` **et** dans `en.json` |
| Couleurs | Uniquement les variables CSS de `tokens.css`, aucune couleur en dur |
| Git | Branches `back/<tâche>`, `front/<tâche>`, `3d/<tâche>`, `design/<tâche>`. Jamais de push direct sur `main`. Une Pull Request par tâche, fusionnée par Sidi Ahmed |
| Commits | Petits et fréquents, préfixés : `back: endpoint health`, `front: bandeau hors ligne` |
| Secrets | Aucun mot de passe ni clé dans le dépôt. Le serveur passe `DB_URL`, `DB_USER`, `DB_PASSWORD`, `CORS_ORIGINS`, `PORT` en variables d'environnement |

## 6. État actuel du backend (déjà fait)

- Spring Boot 3.5, Java 21. Dépendances : Web, Data JPA, Validation, Flyway (+ `flyway-database-postgresql`), PostgreSQL, DevTools.
- `GET /api/health` : renvoie `{"status":"UP","time":...}` avec `Cache-Control: no-store`. Le front l'utilise pour détecter une connexion coupée ou dégradée.
- `IdempotencyFilter` : pour les écritures sous `/api/` portant `Idempotency-Key`, une requête déjà traitée renvoie la réponse enregistrée, avec l'en-tête `Idempotency-Replayed: true`, au lieu d'être retraitée. Cela évite les doublons quand le front renvoie sa file d'attente hors ligne. Ne pas casser ce comportement.
- Table `processed_request` créée par `V1__init.sql`.
- `CorsConfig` : origines lues dans `app.cors.allowed-origins` ; expose l'en-tête `Idempotency-Replayed`.
- `spring.jpa.hibernate.ddl-auto: none` : le schéma est géré **uniquement** par Flyway.
- Défi Traversée (`V2__traversee.sql`) : `GET /api/journey/info`, `GET /api/quiz/questions` (fichiers `journey/info.json` et `quiz/questions.json` des ressources), `POST /api/quiz/scores`, `POST /api/journey/events`, `POST /api/family/pauses`. Erreurs au format `{"error","message"}` (`ApiExceptionHandler`).
- Déploiement Railway : `backend/railway.json` (Root Directory `/backend`), base PostgreSQL Railway. Sans `DB_URL`, l'URL est assemblée depuis `DB_HOST`, `DB_PORT`, `DB_NAME`. Front sur Cloudflare Pages : `https://df-secondaire.pages.dev`.

## 7. Tâches backend restantes (Sidi Ahmed)

1. Dès l'annonce du sujet : concevoir le schéma, l'écrire dans `V2__<nom>.sql`, créer les entités, repositories, services, contrôleurs et DTO.
2. Documenter chaque endpoint dans `docs/api.md` **avant** de le coder, avec des exemples JSON, pour que Sadvi puisse avancer avec des données simulées.
3. Prévoir un champ `updatedAt` sur les entités modifiables (règle de conflit simple : la dernière écriture l'emporte).
4. Optionnel : `POST /api/sync`, qui reçoit en une fois la liste des actions faites hors ligne et renvoie le résultat de chacune.
5. Déploiement sur le sous-domaine **en HTTPS** (obligatoire pour que le service worker fonctionne).

## 8. Tâches des autres membres (pour contexte, pour que le backend leur convienne)

**Sadvi (frontend)**
- PWA avec `vite-plugin-pwa` : mise en cache de l'app, des fichiers `fr.json`/`en.json`, de `questions.json` et des modèles 3D.
- `api/client.js` : seule fonction qui appelle le réseau, délai maximal de 2 s. Hors ligne ou en mode Traversée, elle lit depuis IndexedDB et met les écritures en file d'attente (`outbox.js`).
- Renvoi de la file au retour du réseau : événement `online` + ping de `/api/health` (ne pas se fier uniquement à `navigator.onLine`). Background Sync n'existe pas sur Firefox et Safari.
- `traversee/scenario.js` : suite des 5 événements sur environ 4 minutes (35 minutes, c'est trop long pour une démo), avec une barre de progression Folkestone → Coquelles.
- Le mode Traversée **coupe le réseau dans le code** (via `client.js`) pour que la démo marche sans couper le Wi-Fi de la salle. Une vraie coupure doit aussi être détectée.
- Bandeau d'état permanent, par exemple : « Hors ligne – 3 actions en attente, envoyées automatiquement au retour du réseau ».
- Quiz bilingue à plusieurs joueurs sur le même écran (une famille), entièrement hors ligne.

**Aida (3D)** : navette et tunnel en `.glb` de moins de 2 Mo chacun, fichiers locaux uniquement (pas de CDN), une animation par événement et une image fixe de secours si l'appareil est lent.

**Fatu (design)** : logo, icônes PWA (192 et 512 px, favicon), palettes claire et sombre dans `tokens.css`, maquettes, une icône par événement, 15 à 20 questions de quiz en FR et en EN.

## 9. Les petits détails qui font gagner (à ne pas oublier)

- **HTTPS obligatoire** sur le serveur : sans lui, le service worker ne fonctionne pas et tout le mode hors ligne tombe.
- **Version du cache** du service worker (`cache-v1`, `cache-v2`…) et `skipWaiting()` : sinon les testeurs gardent une ancienne version entre deux déploiements pendant la nuit.
- **Pas de doublons** au renvoi de la file : toujours la même `Idempotency-Key` pour une même action.
- **Traductions en cache** : sinon le passage à l'anglais échoue précisément quand on est hors ligne.
- **Tremblement accessible** : désactivé si l'utilisateur a activé `prefers-reduced-motion`.
- **Mode sombre lisible** : contraste suffisant, pas seulement un fond noir.
- **Messages courts et clairs** : chaque événement affiche une notification d'une ligne qui dit ce qui se passe et ce que l'utilisateur peut encore faire.
- **Intégration au projet principal** : le mode Traversée doit fonctionner sur les vrais écrans du sujet principal, pas sur une page à part.
- **Rien depuis un CDN** : polices, scripts et modèles 3D servis par notre propre serveur.
- **Charte de la Nuit** : le projet doit être produit pendant la nuit. Ne génère pas de grosses fonctionnalités à l'avance ; avant jeudi 16h39, seulement la base technique.

## 10. Démo devant le jury (environ 3 minutes)

1. Montrer l'application normale (sujet principal).
2. Cliquer sur « Embarquer » : le mode Traversée démarre, le bandeau passe hors ligne.
3. Faire une action (créer ou modifier quelque chose) : elle est acceptée et mise en attente.
4. Laisser défiler les événements : tremblement, mode sombre, anglais, français.
5. Pause en famille : jouer deux questions du quiz.
6. Arrivée : le réseau revient, la file est envoyée, le bandeau affiche « Toutes vos actions ont été envoyées », sans doublon en base.

## 11. Comment travailler avec Claude Code dans ce projet

- Avant de coder, résume ce que tu vas faire et quels fichiers tu vas toucher.
- Respecte la structure et les conventions ci-dessus ; si une règle te semble bloquer, demande au lieu de la contourner.
- Ne modifie jamais un fichier de migration déjà exécuté (`V1__init.sql`…) : crée toujours un nouveau `Vn__...sql`.
- Après chaque modification du backend, vérifie que `mvn -q package` passe.
- Mets `docs/api.md` à jour dans le même commit que l'endpoint.
- Écris le code, les commentaires et les messages affichés en français ; les textes pour l'utilisateur passent par `fr.json` et `en.json`.
- Si le sujet principal n'est pas encore connu, demande-le avant d'écrire du code métier.
