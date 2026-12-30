# Setup overview

The repository is built in numbered steps. Each step has its own file here, and since step 10
each change goes through a GitHub issue and pull request:

| Step | File                          | Adds                                           |
| ---- | ----------------------------- | ---------------------------------------------- |
| 1    | `01-repo-basics.md`           | `.gitignore`, `.editorconfig`, README skeleton |
| 2    | `02-workspace-and-tooling.md` | pnpm workspace, TypeScript, ESLint, Prettier   |
| 3    | `03-api-schemas.md`           | Shared Zod schemas                             |
| 4    | `04-api.md`                   | NestJS API with health check                   |
| 5    | `05-game-server.md`           | Game server: engine, WebSocket, chess          |
| 6    | `06-web.md`                   | React web app and the game protocol schemas    |
| 7    | `07-docker.md`                | Docker Compose, nginx with HTTPS               |
| 8    | `08-database.md`              | PostgreSQL                                     |
| 9    | `09-setup-script-and-ci.md`   | `scripts/setup.sh` and GitHub Actions CI       |
| 10   | `10-github-workflow.md`       | Issues, branches, pull requests, templates     |
| 11   | `11-prisma.md`                | Prisma ORM, migrations at container start      |
| 12   | `12-auth.md`                  | Users, sign-up, login, logout, JWT cookie      |
| 13   | `13-matches.md`               | Matches table, internal endpoint to save games |

To set up a new machine, follow [../wsl-quickstart.md](../wsl-quickstart.md).
