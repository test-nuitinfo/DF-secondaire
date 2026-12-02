# Contrat d'API – Mission sous la Manche

Source de vérité entre le backend et le frontend. Tout nouvel endpoint est décrit ici **avant** d'être codé.

## Règles générales

- Toutes les routes sont sous `/api`.
- JSON en camelCase, dates en ISO 8601 UTC (`2026-12-03T16:39:00Z`).
- Chaque écriture (POST, PUT, PATCH, DELETE) envoie l'en-tête `Idempotency-Key: <UUID>`, généré côté client et **conservé** lors des renvois de la file hors ligne.
- Les entités modifiables ont un champ `updatedAt` (la dernière écriture l'emporte).

## Idempotence (toutes les écritures)

| Cas | Réponse |
| --- | --- |
| Première requête avec une clé | traitée normalement, réponse enregistrée |
| Même clé, même méthode, même URL | réponse enregistrée renvoyée telle quelle + en-tête `Idempotency-Replayed: true` ; rien n'est retraité |
| Même clé, autre méthode ou autre URL | `422` `{"error":"Idempotency-Key déjà utilisée pour une autre requête"}` |
| Clé de plus de 100 caractères | `400` |
| Réponse 5xx | non enregistrée : le front peut renvoyer avec la même clé |

Pour le front : une réponse `2xx` ou `4xx` (rejouée ou non) retire l'action de la file ; une erreur réseau, un délai dépassé ou un `5xx` la laisse dans la file.

## Endpoints

### `GET /api/health`

Vérifie que le serveur est joignable. Réponse jamais mise en cache (`Cache-Control: no-store`).

Réponse `200` :

```json
{
  "status": "UP",
  "time": "2026-12-03T16:39:00.123Z"
}
```

## Erreurs

Toute erreur renvoie un corps JSON `{"error": "<code>", "message": "<explication>"}`.

| Statut | Quand | Côté front |
| --- | --- | --- |
| `400` | corps JSON illisible ou champ obligatoire manquant / invalide | rejet définitif, l'action quitte la file |
| `404` | route inconnue | rejet définitif |
| `5xx` | erreur serveur | l'action reste dans la file et sera renvoyée |

## Défi « Mission sous la Manche »

### `GET /api/journey/info`

Informations fixes sur la traversée (mises en cache par le front pour le hors ligne).

Réponse `200` :

```json
{
  "departure": { "code": "FOL", "name": "Folkestone", "country": "UK" },
  "arrival": { "code": "COQ", "name": "Coquelles", "country": "FR" },
  "tunnelLengthKm": 50.45,
  "undersea": { "lengthKm": 37.9 },
  "maxDepthM": 75,
  "durationMin": 35,
  "maxSpeedKmh": 140,
  "shuttleNumber": "LS 7421",
  "boardingLane": "B12"
}
```

### `GET /api/quiz/questions`

Banque de questions bilingue (contenu rédigé par Fatu). `answer` est l'index de la bonne option, `level` vaut `kids`, `family` ou `expert`.

Réponse `200` :

```json
[
  {
    "id": "q01",
    "level": "kids",
    "category": "geography",
    "answer": 1,
    "fr": { "q": "Quels pays le tunnel sous la Manche relie-t-il ?", "options": ["…", "…", "…", "…"], "explain": "…" },
    "en": { "q": "Which countries does the Channel Tunnel connect?", "options": ["…", "…", "…", "…"], "explain": "…" }
  }
]
```

### `POST /api/quiz/scores` (Idempotency-Key)

Résultat d'une partie de quiz en famille. `players` est obligatoire et non vide ; chaque joueur a un `name` non vide.

Corps :

```json
{
  "level": "family",
  "lang": "fr",
  "startedAt": "2026-12-03T20:00:00Z",
  "finishedAt": "2026-12-03T20:04:30Z",
  "questionCount": 6,
  "players": [
    { "name": "Léa", "score": 350, "correct": 3, "answered": 3 },
    { "name": "Papa", "score": 200, "correct": 2, "answered": 3 }
  ]
}
```

Réponse `201` : le corps reçu, avec `id` et `receivedAt`.

```json
{
  "id": 12,
  "level": "family",
  "lang": "fr",
  "startedAt": "2026-12-03T20:00:00Z",
  "finishedAt": "2026-12-03T20:04:30Z",
  "questionCount": 6,
  "players": [{ "name": "Léa", "score": 350, "correct": 3, "answered": 3 }],
  "receivedAt": "2026-12-03T20:31:02Z"
}
```

`400` si `players` est absent ou vide.

### `POST /api/journey/events` (Idempotency-Key)

Un événement de la traversée, souvent envoyé en différé par la file hors ligne. `type` est obligatoire : `tunnel_entry`, `undersea`, `turbulence`, `border`, `pause_suggest`, `tunnel_exit` ou `arrival`. `progress` est compris entre 0 et 1.

Corps :

```json
{
  "eventId": "border",
  "type": "border",
  "progress": 0.45,
  "km": 24.1,
  "occurredAt": "2026-12-03T20:12:00Z",
  "lang": "fr"
}
```

Réponse `201` : le corps reçu, avec `id` et `receivedAt`. `400` si `type` est absent.

### `POST /api/family/pauses` (Idempotency-Key)

Une pause en famille terminée. `checklist` contient les cases cochées parmi `water`, `stretch`, `seat`, `mood`.

Corps :

```json
{
  "startedAt": "2026-12-03T20:15:00Z",
  "endedAt": "2026-12-03T20:19:00Z",
  "durationS": 240,
  "checklist": ["water", "stretch"],
  "progress": 0.6
}
```

Réponse `201` : le corps reçu, avec `id` et `receivedAt`.

<!-- Endpoints du sujet principal : à ajouter ici après l'annonce du jeudi 16h39. -->
