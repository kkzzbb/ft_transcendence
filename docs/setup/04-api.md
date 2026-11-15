# Step 4: API (Express)

## What

`apps/api`: a small Express server on port 3000. It has one endpoint, `GET /api/health`, which
reports whether the database answers. Nothing else yet.

| File            | Purpose                                                             |
| --------------- | ------------------------------------------------------------------- |
| `src/app.ts`    | Builds the Express app; takes its outside dependencies as arguments |
| `src/config.ts` | Reads `PORT` and `DATABASE_URL` from the environment                |
| `src/main.ts`   | The only file that reads the environment and starts the server      |
| `src/*.test.ts` | Tests for the health endpoint and the config parsing                |

## How

- `createApp(deps)` receives `isDatabaseUp` as an argument. Tests pass a fake; `main.ts` passes the
  real Postgres check.
- The response is built with `healthResponseSchema.parse(...)` from `@sauna/api-schemas`, so the
  shape is checked on the way out.
- `main.ts` closes the server and the database connection on `SIGTERM` and `SIGINT`, so Docker can
  stop the container cleanly.

Run it and test it:

```bash
pnpm --filter @sauna/api test
```

```bash
pnpm --filter @sauna/api dev
```

```bash
curl http://localhost:3000/api/health
```

Without a `DATABASE_URL` the answer is `{"status":"ok","db":"down"}`. To run it against a real
database, see [step 8](08-database.md).

## Why

- **Dependencies as arguments, no singletons.** The rule is that only `main.ts` reads the
  environment and builds real services. That makes every route testable without a database
  running, and makes it obvious where things come from.
- **Health check first.** Docker Compose and CI both wait for `/api/health`. Having it from the
  start lets us check the whole stack with one `curl`.
- **Clean shutdown.** Without it, `docker compose down` can cut off a request in progress.
- **`express.json` with a size limit.** A request body is capped at 100 KB, so one client cannot
  exhaust the server with a huge upload.
