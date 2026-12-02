# Contrat d'API attendu par le Frontend (pour Sidi Ahmed — Spring Boot)

Le frontend fonctionne aujourd'hui avec un **serveur fictif** (`src/api/mock/mockServer.js`)
qui respecte exactement ce contrat. Pour brancher le vrai backend :

```bash
# frontend/.env.local
VITE_API_MODE=real
VITE_BACKEND_URL=http://localhost:8080   # proxy Vite en dev : /api → Spring Boot
```

## Règles transverses

| Règle | Détail |
|---|---|
| Préfixe | Toutes les routes sous `/api` |
| Format | JSON (`Content-Type: application/json`) |
| Délai | Le frontend abandonne une requête après **2 s** (`VITE_API_TIMEOUT`) |
| Idempotence | Chaque `POST`/`PUT`/`PATCH`/`DELETE` envoie `Idempotency-Key: <UUID v4>`. **Une même clé peut être renvoyée plusieurs fois** (file hors ligne) : le backend doit renvoyer la réponse initiale sans recréer la ressource. |
| Erreurs | `{"error": "...", "message": "..."}` ; 4xx = rejet définitif (pas de renvoi), 408/429/5xx = renvoi automatique plus tard |
| CORS (si domaine différent) | Autoriser l'en-tête `Idempotency-Key` et les méthodes `GET, POST, PUT` |

## Endpoints

### `GET /api/health`
Sonde de connexion appelée toutes les 5 s (2,5 s si connexion dégradée).
```json
200 { "status": "UP", "time": "2026-12-01T23:00:00Z" }
```

### `GET /api/journey/info`
```json
{ "departure": {"code":"FOL","name":"Folkestone","country":"UK"},
  "arrival":   {"code":"COQ","name":"Coquelles","country":"FR"},
  "tunnelLengthKm": 50.45, "undersea": {"lengthKm": 37.9}, "maxDepthM": 75,
  "durationMin": 35, "maxSpeedKmh": 140, "shuttleNumber": "LS 7421", "boardingLane": "B12" }
```

### `GET /api/quiz/questions`
Tableau de questions bilingues (mis en cache dans IndexedDB pour le hors ligne).
```json
[{ "id": "q01", "level": "kids|family|expert", "category": "history|engineering|geography|safety|fun",
   "answer": 1,
   "fr": { "q": "…", "options": ["…","…","…","…"], "explain": "…" },
   "en": { "q": "…", "options": ["…","…","…","…"], "explain": "…" } }]
```

### `POST /api/quiz/scores` (Idempotency-Key)
```json
{ "level": "family", "lang": "fr", "startedAt": "ISO", "finishedAt": "ISO", "questionCount": 6,
  "players": [{ "name": "Léa", "score": 350, "correct": 3, "answered": 3 }] }
→ 201 { "id": 12, ...payload, "receivedAt": "ISO" }      400 si players[] absent
```

### `POST /api/journey/events` (Idempotency-Key)
Envoyé à chaque événement de la traversée (souvent hors ligne → envoi différé).
```json
{ "eventId": "border", "type": "tunnel_entry|undersea|turbulence|border|pause_suggest|tunnel_exit|arrival",
  "progress": 0.45, "km": 24.1, "occurredAt": "ISO", "lang": "fr" }
→ 201 { "id": 3, ... }
```

### `POST /api/family/pauses` (Idempotency-Key)
```json
{ "startedAt": "ISO", "endedAt": "ISO", "durationS": 240, "checklist": ["water","stretch"], "progress": 0.6 }
→ 201 { "id": 1, ... }
```

## Évolution possible
Si le backend fournit la position réelle du train, le frontend expose déjà
`syncProgress(progress)` dans `TraverseeProvider` : il suffira de l'appeler
avec la valeur reçue au lieu du minuteur local.
