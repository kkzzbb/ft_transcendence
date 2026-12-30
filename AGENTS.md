# AGENTS.md

Instructions for coding agents working in this repository. `CLAUDE.md` and `GEMINI.md` import
this file; edit this one, not them.

## Project

This is our 42 school project, ft_transcendence: a multiplayer browser game, written in TypeScript
end to end (web app, API, game server). The game is chess. The game server runs the full rules
and clocks; the web app does not have a board yet. The README follows a structure the 42 subject requires;
keep its first line and its headings.

Keep three things apart, each in one place:

- **Target**: the modules we aim for, in the README "Modules" section.
- **Setup**: what is built and why, in `docs/setup/`. Describe only what exists.
- **Proposal**: `docs/game-proposal-rapid-chess-arena.md`, the team's first proposal. A source of
  ideas, not the plan. Change it only when the team makes a decision about it (like NestJS for
  the API), not to copy the code or the target into it.

## Layout

| Path                     | What                                                                |
| ------------------------ | ------------------------------------------------------------------- |
| `apps/game`              | Game server (Node 22, `ws`): engine, WebSocket, chess               |
| `apps/web`               | React + Vite + Tailwind CSS browser app                             |
| `apps/api`               | NestJS API (SWC runs its `.ts` files)                               |
| `packages/api-schemas`   | Zod schemas shared by the API and the web app (the contract)        |
| `packages/game-protocol` | Zod schemas for the game WebSocket, used by web app and game server |
| `infra/nginx`            | nginx image: builds the web app, HTTPS, forwards `/api` and `/game` |
| `compose.yaml`           | All services (nginx, api, game, db); only nginx is published        |
| `compose.dev.yaml`       | Dev override: publishes Postgres on 127.0.0.1:5432                  |
| `scripts/setup.sh`       | Development setup and checks                                        |
| `.github/workflows/`     | CI: TypeScript checks and tests, full Docker stack                  |
| `.github/ISSUE_TEMPLATE` | Issue templates (task, bug); `pull_request_template.md` next to it  |
| `docs/setup/`            | One file per setup step: what, how, why                             |
| `docs/wsl-quickstart.md` | Setting up a fresh WSL machine                                      |

## Commands

Run from the repository root. Node 22 and pnpm 10 (`corepack enable`). First time:
`bash scripts/setup.sh` (checks tools, creates `.env`, installs, runs every check).

```bash
pnpm install
pnpm lint          # ESLint, type-aware strictTypeChecked rules
pnpm typecheck     # tsc in every package
pnpm test          # Vitest in every package
pnpm format        # Prettier (format:check in CI)
```

One package: `pnpm --filter @transcendence/api test`. Dev servers:
`pnpm --filter @transcendence/api dev` (port 3000), `pnpm --filter @transcendence/game dev`
(port 4000), `pnpm --filter @transcendence/web dev` (port 5173, proxies `/api` and `/game`).

Before you say a change is done, make this pass:

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm format:check
```

### Whole stack (Docker)

```bash
cp .env.example .env
docker compose up --build --detach --wait   # then https://localhost:8443
docker compose down
docker compose -f compose.yaml -f compose.dev.yaml up --detach --wait db   # Postgres on localhost for dev
```

## Conventions

- **Dependency versions live once**, in the `catalog:` of `pnpm-workspace.yaml`. A package writes
  `"zod": "catalog:"`. Internal packages use `"workspace:*"`.
- **TypeScript is strict** (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`,
  `erasableSyntaxOnly`). No `enum`, no `namespace`, no parameter properties. Import local files
  with the `.ts` extension. Use `import type` for types. Exception: `apps/api` (NestJS) allows
  decorators and parameter properties; see its section below.
- **No build step for TypeScript.** `noEmit` everywhere; packages export their `.ts` source.
  Node runs the game server's `.ts` directly; the API runs through SWC (`@swc-node/register`),
  which compiles each file as it loads, so there is still no `dist/`.
- **Every request/response shape** goes in `packages/api-schemas` as a Zod schema with an inferred
  type. The API parses what it sends; the web app parses what it receives.
- **The browser talks only to its own origin**: `/api/...` for the API, `/game` for the game
  WebSocket. Vite (dev) and nginx (Docker) forward them. Never hard-code hosts or ports.
- **The game protocol lives in `packages/game-protocol`**: message schemas and each game's
  input/state schemas. The game server and the web app both import it; never redefine a message
  shape in either app.
- **React:** function components, logic in plain tested functions, components only wire it up.
  Styling with Tailwind classes. Follow the `react-hooks` lint rules (no ref writes in render).
- **Dependencies as arguments, no singletons.** Only `main.ts` reads the environment and builds
  real services (database, etc.). Everything else receives them, so tests pass fakes.
- **Tests sit next to the code** as `*.test.ts`. New behaviour comes with a test.
- **Formatting:** Prettier, print width 100, 2 spaces. `.editorconfig` and LF line endings.
- **Secrets** go in `.env` (git-ignored). Add every new variable to `.env.example` with a safe
  placeholder.
- **Docker:** only nginx publishes a port. New services get a health check, run as a non-root
  user, and exit cleanly on `SIGTERM`. New HTTP routes or WebSocket paths need a matching
  `location` in `infra/nginx/nginx.conf` and a proxy entry in `apps/web/vite.config.ts`.

### API (`apps/api`, NestJS)

- One folder per feature (`src/health/`, `src/users/`, `src/auth/`, ...) holding its
  `*.module.ts`, `*.controller.ts` and `*.service.ts`. Register the module in `app.module.ts`.
- Routes are served under the global prefix `/api`: `@Controller("users")` answers `/api/users`.
  Exception: `/internal/...`, for calls between our own services. nginx never forwards it, and
  its controllers use `InternalGuard` (see `docs/setup/13-matches.md`).
- Controllers stay thin: they parse input with the Zod schema from `@transcendence/api-schemas`,
  call a service, and return what the service returns. Logic lives in services.
- Inject services by class (`constructor(private readonly users: UsersService)`). Import an
  injected class as a value, never with `import type`, or Nest cannot see it at runtime.
- Outside dependencies (database, clock, ...) come from `main.ts` through `AppModule.forRoot(deps)`
  and are injected with `@Inject(APP_DEPS)`. Never read `process.env` outside `main.ts`.
- The database schema is `prisma/schema.prisma` (see `docs/setup/11-prisma.md`). After changing
  it, run `pnpm --filter @transcendence/api db:migrate --name <change>` and commit the new folder
  in `prisma/migrations/`. Import the client from `src/generated/prisma/client.ts`; it is
  generated on `pnpm install` and ignored by git. Never edit a migration that is on `main`.
- Test a service with `Test.createTestingModule` and fake deps; test routes through `createApp`
  (see `src/app.test.ts`). Vitest uses SWC (`vitest.config.ts`) so decorators work in tests.

### Game server (`apps/game`)

- The server is authoritative: clients send input, the server decides. A game is one class
  implementing `Game` (`src/engine/game.ts`); it never touches the network or the clock.
- Games advance only in `update(dt)` with the fixed `dt`. No `Date.now()`, timers or randomness
  without a seed inside game code, so tests are deterministic.
- Validate every field of client input in `Game.onInput` with a schema from
  `@transcendence/game-protocol` and return `false` on anything odd.
- Everything outside `src/net` and `main.ts` must be unit-testable without sockets.
- The wire protocol is documented in `packages/game-protocol` and `docs/setup/05-game-server.md`.

## CI

`.github/workflows/ci.yml` runs on every push to `main` and every pull request: Prettier, ESLint,
`tsc`, Vitest and the web build; and `docker compose up --wait` with a health check through
nginx. Keep it green.

## Docs

The repository is built in numbered steps, each with a file in `docs/setup/` and a row in
`docs/setup/00-overview.md`. When you add or change a part of the setup, update its doc (What /
How / Why) and the overview table in the same pull request. Keep docs short and plain; explain
the why.

## Workflow: issues and pull requests

All work goes through GitHub (`gh` CLI). Details: `docs/setup/10-github-workflow.md`.

1. **Issue first.** Find the issue for the work (`gh issue list`) or create one with
   `gh issue create` using a template in `.github/ISSUE_TEMPLATE/`: why, what, done when.
2. **Work on your personal branch**: `jin`, `jussi` or `wassem`, one per teammate. Bring it up
   to date with `main` before you start. Never commit directly to `main`.
3. **Pull request** with `gh pr create`, filling in `.github/pull_request_template.md`. The body
   says `Closes #<issue>` so merging closes the issue. One issue per pull request; keep it small.
4. **CI must be green** and a teammate must approve before merging. Merge with "Squash and merge"
   so `main` has one commit per pull request. Keep the branch; never delete a personal branch.
5. **After the merge, reset the branch to `main`** (`git reset --hard origin/main`, then
   `git push --force-with-lease`). The squash made new commits on `main`, so the branch's own
   commits would otherwise show up again in the next pull request.

As an agent: work on the personal branch of the person you are working for; if you can't tell
whose it is, ask. Create the issue and the pull request when you are asked to do work, but never
merge a pull request, approve one, or push to `main` unless explicitly told to. Never reset or
force-push a branch, or touch another person's branch, unless that person asks.

## Git

- Small commits with an imperative subject (`Add ...`, `Fix ...`). The pull request title follows
  the same style; it becomes the commit subject on `main` after the squash.
- Never commit `.env`, `node_modules/`, build output, or generated files other than
  `pnpm-lock.yaml` and Prisma migrations.
