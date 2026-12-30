_This project has been created as part of the 42 curriculum by hyunjkim, jjahkola, wshoweky._

# ft_transcendence

**Rapid Chess Arena**: online chess in the browser with short time controls, written in TypeScript
end to end: web app, API and game server. The project setup is in place; the game is being built.

## Description

Rapid Chess Arena lets people play fast chess games (3 to 15 minutes) against each other over the
internet or against a computer opponent. The server is authoritative: it checks every move and
runs the clocks, so a player cannot cheat from the browser.

Planned features, in order:

- **Chess in the browser**: a full game with checkmate, stalemate, draws, resign and clocks
  (Blitz `3+2`, `5+0`; Rapid `10+0`, `15+10`)
- **Remote players**: real-time 1v1 games over WebSockets
- **AI opponent**: our own Minimax engine with alpha-beta pruning, at three difficulty levels
- **Accounts**: sign-up and login, OAuth, profiles with avatars
- **Stats and match history**: wins, losses, draws and past games
- Later: chat, tournaments, board and piece skins

The modules we aim for are under [Modules](#modules). The team's first proposal,
[docs/game-proposal-rapid-chess-arena.md](docs/game-proposal-rapid-chess-arena.md), has more ideas
than we plan to build; it is a source of ideas, not the plan.

## Instructions

### Requirements

- Docker with Docker Compose
- For development: Node 22, pnpm 10, the GitHub CLI (`gh`)

### Run everything

```bash
cp .env.example .env
docker compose up --build --detach --wait
```

Then open <https://localhost:8443> and accept the self-signed certificate.

### Team setup

Everyone uses the same tools and versions, so code that passes on your machine passes in CI.

| Tool       | Version                     | Why this version                            |
| ---------- | --------------------------- | ------------------------------------------- |
| Node       | 22 (`.nvmrc`)               | Runs the game server's `.ts` files directly |
| pnpm       | 10.28.0                     | Pinned in `package.json` (`packageManager`) |
| GitHub CLI | any recent (`gh`)           | Issues and pull requests from the terminal  |
| Docker     | Desktop, WSL integration on | Runs the whole stack                        |

1. **Install the tools** in a WSL Ubuntu terminal, following
   [docs/wsl-quickstart.md](docs/wsl-quickstart.md) steps 1–4.
2. **Clone and set up:**

   ```bash
   git clone https://github.com/kkzzbb/ft_transcendence.git && cd ft_transcendence
   bash scripts/setup.sh
   ```

   It checks your tools, creates `.env`, installs dependencies and runs every check and test. Fix anything it marks `✗` or `!` and run it again until it says **All set**.

3. **Edit `.env`** and change `POSTGRES_PASSWORD`. Never commit `.env`.
4. **Run it:** `docker compose up --build --detach --wait`, then open <https://localhost:8443>.
   For instant reload while coding, see step 7 of the quickstart.

### Before you push

CI runs these on every push and pull request. Run them first so it stays green:

```bash
pnpm format && pnpm lint && pnpm typecheck && pnpm test
```

Every change goes through an issue and a pull request (see Project Management below). Commit
rules and code conventions are in [AGENTS.md](AGENTS.md);
[docs/setup/](docs/setup/00-overview.md) explains what each part of the setup does and why.

## Team Information

| Member   | Role(s) | Responsibilities |
| -------- | ------- | ---------------- |
| hyunjkim | _TBD_   | _TBD_            |
| jjahkola | _TBD_   | _TBD_            |
| wshoweky | _TBD_   | _TBD_            |

## Project Management

All work is tracked on GitHub:

- **Issues** describe each piece of work (task or bug template) and who is assigned to it.
- **One branch per person** (`jin`, `jussi`, `wassem`), never a direct push to `main`.
- **Pull requests** link their issue (`Closes #12`), must pass CI and get one teammate's approval,
  and are squash-merged so `main` has one commit per change.

The full workflow is in [docs/setup/10-github-workflow.md](docs/setup/10-github-workflow.md).

_Communication channels and meeting rhythm: to be written._

## Technical Stack

| Part        | Technology                                                 |
| ----------- | ---------------------------------------------------------- |
| Web app     | TypeScript, React, Vite, Tailwind CSS                      |
| API         | TypeScript, Node, NestJS, Prisma (ORM), argon2, JWT (jose) |
| Game server | TypeScript, Node, ws                                       |
| Database    | PostgreSQL                                                 |
| Deployment  | Docker Compose, nginx with HTTPS                           |

## Database Schema

PostgreSQL, described in [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma) and
changed only through Prisma migrations.

```mermaid
erDiagram
    users ||--o{ matches : "plays white (whiteId)"
    users ||--o{ matches : "plays black (blackId)"
    users {
        text id PK "UUID"
        text username UK
        text email UK
        text passwordHash "Argon2id"
        timestamp createdAt
    }
    matches {
        text id PK "UUID, made by the game server"
        text whiteId FK
        text blackId FK
        text result "white, black or draw"
        text reason "checkmate, timeout, resign, ..."
        integer initialMs "starting clock"
        integer incrementMs "bonus per move"
        text pgn "all moves, in chess notation"
        timestamp startedAt
        timestamp endedAt
    }
```

- **`users`**: one row per account. Passwords are stored only as hashes.
- **`matches`**: one row per finished game, linked to its two players. A user who has matches
  cannot be deleted.

## Features List

_To be written._

## Modules

**Target.** First the 14 points the subject requires, then extra points for a safety margin.

| Module                                          | Type  | Points | Goal    |
| ----------------------------------------------- | ----- | -----: | ------- |
| Web: frameworks for frontend and backend        | Major |      2 | Minimum |
| Web: real-time features with WebSockets         | Major |      2 | Minimum |
| Gaming: a complete web-based game (chess)       | Major |      2 | Minimum |
| Gaming: remote players                          | Major |      2 | Minimum |
| AI: AI opponent                                 | Major |      2 | Minimum |
| User management: profiles, avatars              | Major |      2 | Minimum |
| User management: OAuth login                    | Minor |      1 | Minimum |
| User management: game statistics, match history | Minor |      1 | Minimum |
| Web: an ORM for the database                    | Minor |      1 | Extra   |
| Web: chat                                       | Minor |      1 | Extra   |
| Gaming: tournament system                       | Minor |      1 | Extra   |
| Gaming: game customization (board, piece skins) | Minor |      1 | Extra   |

Minimum: 14 points. With every extra: 18.

_For each module, once it is done: justification and who worked on it._

## Individual Contributions

_To be written._

## Resources

_References, and how AI was used: for which tasks and which parts of the project._
