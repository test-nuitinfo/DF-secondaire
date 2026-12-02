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

## Déploiement du backend (Railway)

Configuration dans [backend/railway.json](backend/railway.json) (build Docker, healthcheck `/api/health`).

1. Sur https://railway.com : **New Project** > **Deploy from GitHub repo** > `DF-secondaire`.
2. Dans le service créé, **Settings** :
   - **Root Directory** : `/backend`
   - **Config file path** (Config-as-code) : `/backend/railway.json`
3. Dans le projet : **+ Create** > **Database** > **PostgreSQL**.
4. Dans le service backend, **Variables** :

   | Variable | Valeur |
   | --- | --- |
   | `DB_HOST` | `${{Postgres.PGHOST}}` |
   | `DB_PORT` | `${{Postgres.PGPORT}}` |
   | `DB_NAME` | `${{Postgres.PGDATABASE}}` |
   | `DB_USER` | `${{Postgres.PGUSER}}` |
   | `DB_PASSWORD` | `${{Postgres.PGPASSWORD}}` |
   | `CORS_ORIGINS` | `https://df-secondaire.pages.dev` |

   `PORT` est fourni par Railway, ne pas le définir.
5. **Settings** > **Networking** > **Generate Domain**, puis vérifier : `curl https://<domaine>.up.railway.app/api/health`.

Chaque push sur `main` redéploie automatiquement.

Côté front (Cloudflare Pages) : `VITE_API_MODE=real` et `VITE_API_BASE_URL=https://<domaine>.up.railway.app/api`, puis redéployer.

## Organisation Git

Branches `back/<tâche>`, `front/<tâche>`, `3d/<tâche>`, `design/<tâche>`. Pas de push direct sur `main` : une Pull Request par tâche, fusionnée par Sidi Ahmed.
