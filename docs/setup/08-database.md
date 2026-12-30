# Step 8: PostgreSQL

## What

A `db` service in `compose.yaml` running PostgreSQL 18, connected to the API. After this step
`/api/health` answers `{"status":"ok","db":"up"}`.

| File               | Change                                                                   |
| ------------------ | ------------------------------------------------------------------------ |
| `compose.yaml`     | `db` service with a health check and a `db-data` volume; API waits on it |
| `compose.dev.yaml` | Publishes Postgres on `127.0.0.1:5432`, for development only             |
| `.env.example`     | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL`      |
| `apps/api`         | `dev` script loads the root `.env` (`--env-file-if-exists`)              |

## How

- **Credentials come from `.env`.** Compose refuses to start if `POSTGRES_PASSWORD` is missing.
  The database and user are created with these values the first time the volume is empty;
  changing them later means `docker compose down -v` (which deletes all data).
- **Inside Docker** Compose builds the API's `DATABASE_URL` itself, pointing at host `db`.
- **Data persists** in the `db-data` volume across restarts and rebuilds.
- **Not published.** Like the API and the game server, Postgres is reachable only inside Docker.
  For development, `compose.dev.yaml` publishes it on localhost only.

Run the API outside Docker against a real database:

```bash
docker compose -f compose.yaml -f compose.dev.yaml up --detach --wait db
```

```bash
pnpm --filter @transcendence/api dev
```

Open a SQL prompt:

```bash
docker compose exec db psql -U transcendence transcendence
```

The API reaches the database through Prisma, from [step 11](11-prisma.md) on. The tables come with the features that need them: `users` in step 12, `matches` in step 13. The README's "Database Schema" section shows them all; update it when you change the schema.

## Why

- **PostgreSQL** is a reliable, well-documented relational database, and user accounts, friends,
  match history and stats are relational data.
- **Health check plus `depends_on`.** The API starts only when Postgres accepts connections, so
  the first requests never fail with "connection refused".
- **Secrets stay out of git.** The subject requires credentials in a git-ignored `.env`; the
  `:?` check in `compose.yaml` makes a missing password a clear error instead of a silent default.
- **Localhost-only dev port.** Binding to `127.0.0.1` means the database is not exposed to the
  local network even while developing.
