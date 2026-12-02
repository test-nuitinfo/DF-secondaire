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

<!-- Endpoints du sujet principal : à ajouter ici après l'annonce du jeudi 16h39. -->
