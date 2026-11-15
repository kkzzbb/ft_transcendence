# AGENTS.md

Instructions for coding agents working in this repository. `CLAUDE.md` and `GEMINI.md` import
this file; edit this one, not them.

## Project

SAUNA is a 42 school project (ft_transcendence): a multiplayer browser game with a C++ game server
and a TypeScript web app. The game itself is not chosen yet, so the code is setup and plumbing,
not gameplay. The README follows a structure the 42 subject requires; keep its first line and its
headings.

## Layout

| Path                     | What                                                                |
| ------------------------ | ------------------------------------------------------------------- |
| `apps/game`              | C++20 game server: engine, WebSocket, placeholder game              |
| `apps/web`               | React + Vite + Tailwind CSS browser app                             |
| `apps/api`               | Express API (TypeScript, Node 22 runs `.ts` directly)               |
| `packages/api-schemas`   | Zod schemas shared by the API and the web app (the contract)        |
| `packages/game-protocol` | Zod schemas for the game server's WebSocket messages                |
| `infra/nginx`            | nginx image: builds the web app, HTTPS, forwards `/api` and `/game` |
| `compose.yaml`           | All services (nginx, api, game, db); only nginx is published        |
| `compose.dev.yaml`       | Dev override: publishes Postgres on 127.0.0.1:5432                  |
| `scripts/setup.sh`       | Development setup and checks                                        |
| `.github/workflows/`     | CI: TypeScript checks, C++ build/tests, full Docker stack           |
| `docs/setup/`            | One file per setup step: what, how, why                             |
| `docs/wsl-quickstart.md` | Setting up a fresh WSL machine                                      |

## Commands

Run from the repository root. Node 22 and pnpm 10 (`corepack enable`). First time:
`bash scripts/setup.sh` (checks tools, creates `.env`, installs, builds, runs every test).

```bash
pnpm install
pnpm lint          # ESLint, type-aware strictTypeChecked rules
pnpm typecheck     # tsc in every package
pnpm test          # Vitest in every package
pnpm format        # Prettier (format:check in CI)
```

One package: `pnpm --filter @sauna/api test`. Dev servers: `pnpm --filter @sauna/api dev`
(port 3000), `pnpm --filter @sauna/web dev` (port 5173, proxies `/api` and `/game`).

Before you say a change is done, make this pass:

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm format:check
```

### Game server (C++)

From `apps/game`. CMake downloads its libraries (IXWebSocket, nlohmann/json, doctest).

```bash
cmake --preset debug && cmake --build --preset debug -j   # Debug, ASan/UBSan, tests
ctest --preset debug
clang-format -i $(git ls-files '*.cpp' '*.hpp')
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
  with the `.ts` extension. Use `import type` for types.
- **No build step for TypeScript.** `noEmit` everywhere; packages export their `.ts` source.
- **Every request/response shape** goes in `packages/api-schemas` as a Zod schema with an inferred
  type. The API parses what it sends; the web app parses what it receives.
- **The browser talks only to its own origin**: `/api/...` for the API, `/game` for the game
  WebSocket. Vite (dev) and nginx (Docker) forward them. Never hard-code hosts or ports.
- **Game protocol changes touch both sides**: `apps/game/src/engine/room.hpp` (and the game's
  `onInput`/`snapshot`) and `packages/game-protocol`, in the same commit.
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

### C++ (`apps/game`)

- C++20, `-Wall -Wextra -Wpedantic -Wshadow -Wconversion -Werror` on our targets. Formatting is
  `.clang-format` at the root (Google base, 4 spaces, 100 columns).
- The server is authoritative: clients send input, the server decides. A game is one class
  implementing `sauna::Game` (`src/engine/game.hpp`); it never touches the network or the clock.
- Only the game loop thread touches a `Game` or the `Room`. Network threads only push into
  `EventQueue`. Don't add locks to game code.
- Validate every field of client input in `Game::onInput` and return `false` on anything odd.
- Everything outside `src/net` and `main.cpp` must be unit-testable without sockets; add tests in
  `tests/` and list new files in `CMakeLists.txt`.
- The wire protocol is documented in `src/engine/room.hpp` and `docs/setup/05-game-server.md`.

## CI

`.github/workflows/ci.yml` runs on every push to `main` and every pull request: Prettier, ESLint,
`tsc`, Vitest and the web build; `clang-format --dry-run --Werror`, the C++ debug build and
`ctest`; and `docker compose up --wait` with a health check through nginx. Keep it green.

## Docs

The repository is built in numbered steps, each one commit with a file in `docs/setup/` and a row
in `docs/setup/00-overview.md`. When you add or change a part of the setup, update its doc (What /
How / Why) and the overview table in the same commit. Keep docs short and plain; explain the why.

## Git

- Small commits with an imperative subject (`Add ...`, `Fix ...`).
- Never commit `.env`, `node_modules/`, build output, or generated files other than
  `pnpm-lock.yaml`.
