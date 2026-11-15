# Step 9: Setup script and CI

## What

| File                       | Purpose                                                       |
| -------------------------- | ------------------------------------------------------------- |
| `scripts/setup.sh`         | Checks tools, creates `.env`, installs, builds, runs checks   |
| `.github/workflows/ci.yml` | Runs every check on each push to `main` and each pull request |

## How

**`bash scripts/setup.sh`** is safe to run again at any time. It:

1. checks for Node 22+, pnpm, CMake, a C++ compiler and Docker, and stops with a clear message
   if one is missing (a missing `clang-format` is only a warning);
2. copies `.env.example` to `.env` if there is no `.env` yet;
3. runs `pnpm install`;
4. builds the game server in debug mode;
5. runs lint, type checks and every test, TypeScript and C++.

**CI** has three jobs that run in parallel:

| Job          | Checks                                                                                |
| ------------ | ------------------------------------------------------------------------------------- |
| `typescript` | Prettier, ESLint, `tsc`, Vitest, and the production build of the web app              |
| `game`       | `clang-format`, then the debug build (warnings are errors, sanitizers on) and `ctest` |
| `stack`      | `docker compose up --wait`, then `/api/health` through nginx must say `db: up`        |

## Why

- **A new teammate is productive in minutes.** One script instead of a page of commands, and it
  says exactly what is missing.
- **CI is the referee.** "It works on my machine" stops mattering: a pull request is green or it
  isn't, on a clean machine, for everyone.
- **The `stack` job tests what evaluators will run.** It builds every image and starts the real
  stack with the same command as the README, so a broken Dockerfile or nginx config is caught
  on the pull request, not on evaluation day.
- **The C++ tests run with sanitizers in CI**, so memory bugs fail the build even if they never
  crashed on a laptop.
