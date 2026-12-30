# Step 11: Prisma and migrations

## What

The API talks to PostgreSQL through [Prisma](https://www.prisma.io/), an ORM: the tables are
described once in `apps/api/prisma/schema.prisma`, and Prisma generates a typed client from it
and the SQL migrations that change the database. Migrations run by themselves when the API
container starts. The first migration
is empty and only proves that migrations run; tables come with the features that need them
(`users` in step 12, `matches` in step 13).

| File                             | Purpose                                                          |
| -------------------------------- | ---------------------------------------------------------------- |
| `apps/api/prisma/schema.prisma`  | The schema: tables (models), the generator, the database type    |
| `apps/api/prisma/migrations/`    | One folder of SQL per change, applied in order; kept in git      |
| `apps/api/prisma.config.ts`      | Settings for the Prisma CLI: where the schema is, the URL        |
| `apps/api/src/database.ts`       | `createDatabase(url)`: the Prisma client, called in `main.ts`    |
| `apps/api/src/generated/prisma/` | The generated client, made by `prisma generate`; ignored by git  |
| `apps/api/Dockerfile`            | Generates the client at build time; runs migrations at start     |
| `pnpm-workspace.yaml`            | Prisma versions; lets Prisma download its engine when installing |

## How

- **The client is generated, never committed.** `pnpm install` runs `prisma generate` (the API's
  `postinstall` script), so a fresh clone, CI and the Docker build all have it. After changing
  `schema.prisma`, run `pnpm install` or `pnpm --filter @transcendence/api exec prisma generate`.
- **Import it from `./generated/prisma/client.ts`**, like any local file. It is TypeScript, so
  there is still no build step.
- **The URL comes from `DATABASE_URL`**: from the root `.env` outside Docker (read by
  `prisma.config.ts`, like `pnpm dev`), from `compose.yaml` inside.
- **Docker applies migrations at start.** The API container runs `prisma migrate deploy` and
  then starts the API, so `docker compose up` always has an up-to-date database.
- **`/api/health`** checks the database with a `SELECT 1` through Prisma.
- **The client reaches the API through `AppModule.forRoot(deps)`** as `deps.db`, like every outside dependency, so tests pass a fake (or `undefined`) instead of a real database.

Change the schema (with the dev database running, see step 8):

```bash
docker compose -f compose.yaml -f compose.dev.yaml up --detach --wait db
```

```bash
pnpm --filter @transcendence/api db:migrate --name add-users
```

This writes a new folder in `prisma/migrations/`, and applies it to your database. It does not regenerate the client (Prisma 7 no longer does): run `pnpm --filter @transcendence/api exec prisma generate` afterwards. Commit the migration folder together with the schema change. Never edit a migration that is already on `main`; make a new one instead.

Apply the migrations without creating new ones (what Docker does):

```bash
pnpm --filter @transcendence/api db:deploy
```

## Why

- **An ORM is a module in the subject**, and Prisma is a common, well-documented choice for TypeScript: the generated client knows every table and column, so a typo in a query is a type error, not a runtime crash.
- **Migrations in git** give every machine, CI and the evaluation the same database, built step by step from an empty one, and show how the schema grew.
- **Migrations at container start**, not by hand, so nobody forgets them and a fresh `docker compose up` works with no extra step.
- **Prisma 7 with the `pg` driver adapter.** Prisma 7 talks to the database through a normal Node driver instead of its own engine; its `prisma-client` generator writes TypeScript into our source tree, which fits our no-build-step setup.
- **Generated code stays out of git** (and out of ESLint and Prettier), so diffs only show what people wrote.
