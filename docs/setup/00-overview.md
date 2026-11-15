# Setup overview

The repository is built in numbered steps. Each step is one commit and has its own file here:

| Step | File                          | Adds                                           |
| ---- | ----------------------------- | ---------------------------------------------- |
| 1    | `01-repo-basics.md`           | `.gitignore`, `.editorconfig`, README skeleton |
| 2    | `02-workspace-and-tooling.md` | pnpm workspace, TypeScript, ESLint, Prettier   |
| 3    | `03-api-schemas.md`           | Shared Zod schemas                             |
| 4    | `04-api.md`                   | Express API with health check                  |
| 5    | `05-game-server.md`           | C++ game server: engine, WebSocket, Sandbox    |
| 6    | `06-web.md`                   | React web app and the game protocol schemas    |
| 7    | `07-docker.md`                | Docker Compose, nginx with HTTPS               |
| 8    | `08-database.md`              | PostgreSQL                                     |
| 9    | `09-setup-script-and-ci.md`   | `scripts/setup.sh` and GitHub Actions CI       |

To set up a new machine, follow [../wsl-quickstart.md](../wsl-quickstart.md).
