_This project has been created as part of the 42 curriculum by kkzzbb, <login2>, <login3>._

# ft_transcendence

A multiplayer browser game, written in TypeScript end to end: web app, API and game server.
The game itself is still being chosen; this repository currently holds the project setup.

## Description

_To be written once the game is chosen: goal, overview, key features._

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

| Member | Role(s) | Responsibilities |
| ------ | ------- | ---------------- |
| kkzzbb | _TBD_   | _TBD_            |
| _TBD_  | _TBD_   | _TBD_            |
| _TBD_  | _TBD_   | _TBD_            |

## Project Management

All work is tracked on GitHub:

- **Issues** describe each piece of work (task or bug template) and who is assigned to it.
- **One branch per issue** (`12-login-page`), never a direct push to `main`.
- **Pull requests** link their issue (`Closes #12`), must pass CI and get one teammate's approval,
  and are squash-merged so `main` has one commit per change.

The full workflow is in [docs/setup/10-github-workflow.md](docs/setup/10-github-workflow.md).

_Communication channels and meeting rhythm: to be written._

## Technical Stack

| Part        | Technology                            |
| ----------- | ------------------------------------- |
| Web app     | TypeScript, React, Vite, Tailwind CSS |
| API         | TypeScript, Node, NestJS (Express)    |
| Game server | TypeScript, Node, ws                  |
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
