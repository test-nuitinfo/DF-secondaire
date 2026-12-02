# Mission sous la Manche – Nuit de l'Info 2026

Projet de l'équipe pour la Nuit de l'Info 2026, avec le défi Getlink Eurotunnel « Résilience et expérience utilisateur ».
Les règles du projet sont dans [CLAUDE.md](CLAUDE.md), le contrat d'API dans [docs/api.md](docs/api.md).

## Lancer en local

Avec Docker :

```bash
docker compose up --build
curl http://localhost:8080/api/health
```

Sans Docker (PostgreSQL déjà lancé, base `manche`) :

```bash
cd backend
mvn spring-boot:run
```

## Variables d'environnement (serveur)

| Variable | Exemple |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/manche` (ou, à la place, `DB_HOST` + `DB_PORT` + `DB_NAME`) |
| `DB_USER` | `manche` |
| `DB_PASSWORD` | (secret, jamais dans le dépôt) |
| `CORS_ORIGINS` | `https://equipe.exemple.fr` (plusieurs séparées par des virgules) |
| `PORT` | `8080` |

## Déploiement du backend (Render)

Le fichier [render.yaml](render.yaml) décrit le backend (Docker) et sa base PostgreSQL.

1. Sur https://dashboard.render.com : **New** > **Blueprint**, puis choisir le dépôt `DF-secondaire` (branche `main`).
2. Saisir `CORS_ORIGINS` : l'URL HTTPS du front (plusieurs séparées par des virgules).
3. **Apply**. Chaque push sur `main` redéploie ensuite automatiquement.
4. Vérifier : `curl https://<service>.onrender.com/api/health`.

Côté front : `VITE_API_MODE=real` et `VITE_API_BASE_URL=https://<service>.onrender.com/api`.

## Organisation Git

Branches `back/<tâche>`, `front/<tâche>`, `3d/<tâche>`, `design/<tâche>`. Pas de push direct sur `main` : une Pull Request par tâche, fusionnée par Sidi Ahmed.
