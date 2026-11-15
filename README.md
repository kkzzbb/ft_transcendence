_This project has been created as part of the 42 curriculum by kkzzbb, <login2>, <login3>._

# SAUNA

A multiplayer browser game with a C++ game server and a TypeScript web app.
The game itself is still being chosen; this repository currently holds the project setup.

## Description

_To be written once the game is chosen: goal, overview, key features._

## Instructions

### Requirements

- Docker with Docker Compose
- For development: Node 22, pnpm 10, CMake 3.20+, a C++20 compiler, clang-format

### Run everything

```bash
cp .env.example .env
docker compose up --build --detach --wait
```

Then open <https://localhost:8443> and accept the self-signed certificate.

### Team setup

Everyone uses the same tools and versions, so code that passes on your machine passes in CI.

| Tool         | Version                     | Why this version                                          |
| ------------ | --------------------------- | --------------------------------------------------------- |
| Node         | 22 (`.nvmrc`)               | Runs the API's `.ts` files directly                       |
| pnpm         | 10.28.0                     | Pinned in `package.json` (`packageManager`)               |
| clang-format | 18                          | Same as CI (Ubuntu 24.04); others format code differently |
| CMake        | 3.20+                       | Game server build presets                                 |
| Docker       | Desktop, WSL integration on | Runs the whole stack                                      |

1. **Install the tools** in a WSL Ubuntu terminal, following
   [docs/wsl-quickstart.md](docs/wsl-quickstart.md) steps 1–4.
2. **Clone and set up:**

   ```bash
   git clone https://github.com/kkzzbb/SAUNA.git && cd SAUNA
   bash scripts/setup.sh
   ```

   It checks your tools, creates `.env`, installs dependencies, builds the game server and runs
   every test. Fix anything it marks `✗` or `!` and run it again until it says **All set**.

3. **Edit `.env`** and change `POSTGRES_PASSWORD`. Never commit `.env`.
4. **Run it:** `docker compose up --build --detach --wait`, then open <https://localhost:8443>.
   For instant reload while coding, see step 7 of the quickstart.

### Before you push

CI runs these on every push and pull request. Run them first so it stays green:

```bash
pnpm format && pnpm lint && pnpm typecheck && pnpm test     # TypeScript
cd apps/game && clang-format -i $(git ls-files '*.cpp' '*.hpp') \
  && cmake --build --preset debug -j && ctest --preset debug  # C++
```

Commit rules and code conventions are in [AGENTS.md](AGENTS.md);
[docs/setup/](docs/setup/00-overview.md) explains what each part of the setup does and why.

## Team Information

| Member | Role(s) | Responsibilities |
| ------ | ------- | ---------------- |
| kkzzbb | _TBD_   | _TBD_            |
| _TBD_  | _TBD_   | _TBD_            |
| _TBD_  | _TBD_   | _TBD_            |

## Project Management

_How work is organized, tools, communication channels._

## Technical Stack

| Part        | Technology                            |
| ----------- | ------------------------------------- |
| Web app     | TypeScript, React, Vite, Tailwind CSS |
| API         | TypeScript, Node, Express             |
| Game server | C++20, CMake                          |
| Database    | PostgreSQL                            |
| Deployment  | Docker Compose, nginx with HTTPS      |

## Database Schema

_To be written._

## Features List

_To be written._

## Modules

_Chosen modules, points, justification, who worked on each._

## Individual Contributions

_To be written._

## Resources

_References, and how AI was used: for which tasks and which parts of the project._
