# Step 4: API (NestJS)

## What

`apps/api`: a [NestJS](https://docs.nestjs.com) server on port 3000.
This step set it up with one endpoint, `GET /api/health`, which reports whether the database
answers. Later steps added features in the same style: accounts and login ([step 12](12-auth.md))
and saving finished games ([step 13](13-matches.md)).

| File                                      | Purpose                                                             |
| ----------------------------------------- | ------------------------------------------------------------------- |
| `src/main.ts`                             | The only file that reads the environment and builds real services   |
| `src/config.ts`                           | Reads the port, database URL and secrets from the environment       |
| `src/deps.ts`                             | `AppDeps` (outside dependencies) and its injection token `APP_DEPS` |
| `src/app.ts`                              | `createApp(deps)`: builds the Nest app (`/api` prefix, body limit)  |
| `src/app.module.ts`                       | Root module; `AppModule.forRoot(deps)` makes `deps` injectable      |
| `src/health/`                             | The health feature: module, controller (route) and service (logic)  |
| `src/auth/`, `src/users/`, `src/matches/` | The other features, one folder each                                 |
| `src/badRequest.ts`                       | Turns Zod errors into a readable 400 answer                         |
| `src/*.test.ts`, `src/**/*.test.ts`       | Tests, next to the code they check                                  |
| `vitest.config.ts`                        | Runs tests through SWC so decorators work                           |

## How

- **One folder per feature.** Each has a module (wires it together), a controller (routes, thin) and a service (the logic). `auth`, `users` and `matches` follow `src/health/`, and so do new features; each is added to `imports` in `app.module.ts`.
- **Why three files per feature.** The module says what belongs together, the controller only turns HTTP into a call (parse the body, call the service, return), and the service holds the logic. So a service can be tested without HTTP, and a route without a database.
  The cost: more files and some boilerplate for small features, and logic that is not in a service (or a plain helper like `auth/password.ts`) is in the wrong place.
- **Dependencies as arguments.** `main.ts` builds the real database check and passes it to `createApp(deps)`. `AppModule.forRoot(deps)` registers it under the `APP_DEPS` token, and a
  service asks for it with `@Inject(APP_DEPS)`. Services are injected by class:
  `constructor(private readonly health: HealthService)`.
- **Global prefix.** `createApp` sets `/api`, so `@Controller("health")` answers `/api/health`, the path nginx and Vite forward. Only `/internal/...` is served without it, so it stays inside Docker (see [step 13](13-matches.md)).
- **Shapes from `@transcendence/api-schemas`.** The service builds its answer with `healthResponseSchema.parse(...)`, so the shape is checked on the way out.
- **Clean shutdown.** `main.ts` closes the app and the database connection on `SIGTERM` and `SIGINT`, so Docker can stop the container cleanly.

Run it and test it:

```bash
pnpm --filter @transcendence/api test
```

```bash
pnpm --filter @transcendence/api dev
```

```bash
curl http://localhost:3000/api/health
```

Without a `DATABASE_URL` the answer is `{"status":"ok","db":"down"}`. To run it against a real
database, see [step 8](08-database.md).

### Decorators and SWC

Nest is built on decorators (`@Module`, `@Controller`, `@Injectable`) and on the type metadata they emit, which tells Nest what to inject. That is not erasable syntax, so Node's built-in type
stripping cannot run it. Instead:

- **Running:** `node --import @swc-node/register/esm-register src/main.ts` (the `dev` and `start` scripts, and the Dockerfile). [SWC](https://swc.rs) compiles each file in memory as it loads, reading `apps/api/tsconfig.json`. There is still no build step and no `dist/`.
- **Testing:** `vitest.config.ts` uses `unplugin-swc`, because Vitest's default transformer (esbuild) does not emit decorator metadata.
- **Type checking:** `apps/api/tsconfig.json` turns on `experimentalDecorators` and `emitDecoratorMetadata`, and turns off `erasableSyntaxOnly` (Nest code uses parameter properties). These exceptions apply to the API only.
- **Linting:** `eslint.config.js` allows classes that only carry a decorator (Nest modules).

One trap: import an injected class as a value (`import { UsersService }`), not with `import type`. A type import disappears at runtime, so Nest would not know what to inject. `tsc` reports it as an error.

## Why

- **NestJS over plain Express.** The API will grow to users, OAuth, profiles, friends, chat, matches and tournaments. Nest gives every feature the same shape (module, controller, service), so teammates find code in the same places. Its dependency injection is our "dependencies as arguments" rule built in, and `@nestjs/passport` can provide guards for OAuth (Google) later.
- **Express only underneath.** We write NestJS code only. Nest needs an HTTP layer to run on, and we use its default, Express (`@nestjs/platform-express`), so Express middleware such as Multer for avatar uploads still works inside Nest.
- **Nest 12 is ESM**, like the rest of the repository (`"type": "module"`), so imports work the same way as in the other packages.
- **SWC instead of a build step.** Compiling in memory keeps the same workflow as the game server (`node src/main.ts`, edit and reload) and avoids a `dist/` folder that could get out of date. SWC is fast enough that start-up takes well under a second.
- **The game server stays plain `ws`.** Its engine is small, fully tested without sockets, and needs no framework; Nest WebSocket gateways would only add weight there.
- **Health check first.** Docker Compose and CI both wait for `/api/health`. Having it from the start lets us check the whole stack with one `curl`.
- **Body size limit.** A JSON body is capped at 100 KB, so one client cannot exhaust the server with a huge upload. `x-powered-by` is off so the server does not advertise its framework.
