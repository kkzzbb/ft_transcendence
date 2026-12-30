# Step 13: Saving finished games

## What

Finished games are stored in a `matches` table. The game server sends each one to the API; browsers
must never be able to, or players could invent their own wins. The sending side is not built yet (#32).

| Request to `POST /internal/matches`     | Answer                                   |
| --------------------------------------- | ---------------------------------------- |
| Right secret, valid game                | 201, saved                               |
| The same game again (same `id`)         | 201, nothing changes                     |
| Bad body, or a player who doesn't exist | 400                                      |
| Wrong or missing secret                 | 401                                      |
| No `INTERNAL_SECRET` or no database     | 503                                      |
| Anything from outside Docker            | 404 from nginx; it never reaches the API |

| File                             | Purpose                                                  |
| -------------------------------- | -------------------------------------------------------- |
| `prisma/schema.prisma` (`Match`) | The `matches` table, linked twice to `users`             |
| `src/matches/internal.guard.ts`  | Checks the secret header before anything else            |
| `src/matches/matches.*.ts`       | The route and the saving                                 |
| `src/app.ts`                     | Serves `/internal/...` without the `/api` prefix         |
| `packages/api-schemas`           | `saveMatchRequestSchema`: the request body               |
| `infra/nginx/nginx.conf`         | Answers 404 for `/internal/` and drops the secret header |

## How

- **The secret** is `INTERNAL_SECRET` (in `.env`, at least 32 characters; `openssl rand -base64 48`). Compose gives it to `api` and `game`. It is sent in the `X-Internal-Secret` header.
- **The game server makes the match `id`** (a UUID) and uses the same one when it retries.
- **`result` and `reason`** use the lists in `packages/game-protocol`, so the game server and the API always agree on them.
- **PGN** (Portable Game Notation) is the standard text format for chess moves: `1. e4 e5 2. Nf3 Nc6`.

If your `.env` is older than this step, add `INTERNAL_SECRET` to it (see `.env.example`), or
`docker compose up` stops and asks for it.

## Why

- **Two locks.** nginx keeps outsiders away even if the secret leaks; the secret still protects the endpoint if the nginx configuration breaks.
- **Its own secret, not `JWT_SECRET`.** One proves who a player is, the other that a request comes from our game server. If one leaks, the other still holds.
- **An `id` from the sender.** If the API saves a game but its answer gets lost, the game server sends it again. The same `id` means it is still saved only once.
- **Users with matches cannot be deleted** (the database refuses), so a game never loses a player.
