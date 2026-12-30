# Step 12: Users, sign-up, login and logout

## What

Players have accounts. The API stores users in a `users` table, hashes passwords with Argon2id, and keeps people logged in with a signed token (JWT) in an `HttpOnly` cookie.

| Route                   | Answers                                                             |
| ----------------------- | ------------------------------------------------------------------- |
| `POST /api/auth/signup` | 201 and the user; 400 bad body; 409 username or email taken         |
| `POST /api/auth/login`  | 200, the user and the `session` cookie; 401 wrong login or password |
| `POST /api/auth/logout` | 204 and deletes the cookie                                          |
| `GET /api/users/me`     | 200 and the logged-in user; 401 without a valid session             |

| File                            | Purpose                                                     |
| ------------------------------- | ----------------------------------------------------------- |
| `prisma/schema.prisma` (`User`) | The `users` table: uuid `id`, unique `username` and `email` |
| `src/auth/password.ts`          | Hash and verify passwords (Argon2id)                        |
| `src/auth/token.ts`             | Create and verify the JWT (HS256, 7 days)                   |
| `src/auth/cookie.ts`            | The cookie name and reading it from the `Cookie` header     |
| `src/auth/auth.*.ts`            | Sign-up, login and logout                                   |
| `src/users/users.*.ts`          | `GET /api/users/me`                                         |
| `src/auth/fakeDb.ts`            | An in-memory `db.user` for tests                            |
| `packages/api-schemas`          | `signupRequestSchema`, `loginRequestSchema`, `userSchema`   |

## How

- **Login takes a username or an email** in one field, `login`. A username cannot contain `@`, so the API knows which one it is.
- **The token**, agreed with the game server (#30):
  - secret `JWT_SECRET` (in `.env`, at least 32 characters; `openssl rand -base64 48`)
  - HS256, valid for 7 days
  - payload `{ sub: <user id>, username }`
- **The cookie** is `session`, with `HttpOnly; Secure; SameSite=Lax; Path=/` and the same 7 days. Logout sends it again, empty and expired, with the same options.
- **Responses never contain the hash**: every user goes through `toPublicUser`, which parses with `userSchema` and drops any other field.

Try it through nginx (`docker compose up --build --detach --wait`):

```bash
curl -k -c /tmp/jar -X POST https://localhost:8443/api/auth/signup \
  -H 'content-type: application/json' \
  -d '{"username":"hive","email":"hive@example.com","password":"helsinki"}'
curl -k -c /tmp/jar -X POST https://localhost:8443/api/auth/login \
  -H 'content-type: application/json' -d '{"login":"hive","password":"helsinki"}'
curl -k -b /tmp/jar https://localhost:8443/api/users/me
```

## Why

- Argon2id is the current first recommendation for passwords (OWASP): slow and memory-hard, so stolen hashes are expensive to crack. Each hash has its own random salt.
- A JWT in a cookie lets the game server check who a WebSocket belongs to with the same secret, without asking the API or the database.
- HttpOnly keeps JavaScript (and so an XSS bug) away from the token, Secure sends it only over HTTPS, and SameSite=Lax keeps other sites' forms from using it.
- One error for a wrong password and an unknown user, so the login form cannot be used to find out which accounts exist.
- Limits, known and accepted for now: a token stays valid until it expires even after logout (nothing on the server remembers tokens); login answers a little faster for unknown users; two sign-ups with the same name at the same moment give 500 instead of 409.
- **Two features, `auth` and `users`.** `auth` changes who you are logged in as (sign-up, login, logout); `users` reads user data (`/me` now; profiles and friends later). Later user routes go in `users` without making `auth` grow.
- **Small helpers next to the services.** `password.ts`, `token.ts` and `cookie.ts` are plain functions, each tested on its own in a few lines, with no Nest, HTTP or database. The services only combine them. The cost is more files; the gain is that each security-sensitive piece is small enough to review at a glance.
- **`jose` instead of `@nestjs/jwt`.** The game server is plain `ws`, not Nest, and must check the same token; `jose` works in both, with no dependencies. Passport may still come for OAuth (Google) later.
