# Step 3: Shared API schemas

## What

`packages/api-schemas`: one small package that describes the shape of every request and response
between the web app and the API, plus the finished games the game server sends to the API.

| Schema                                      | Used by                                     |
| ------------------------------------------- | ------------------------------------------- |
| `healthResponseSchema`                      | `GET /api/health`                           |
| `signupRequestSchema`, `loginRequestSchema` | `POST /api/auth/signup`, `/api/auth/login`  |
| `userSchema`                                | Every response with a user                  |
| `saveMatchRequestSchema`                    | `POST /internal/matches` (game server only) |

## How

- Schemas are written with [Zod](https://zod.dev). A schema is both a runtime check and a
  TypeScript type, for example:

  ```ts
  export const healthResponseSchema = z.object({
    status: z.literal("ok"),
    db: z.enum(["up", "down"]),
  });
  export type HealthResponse = z.infer<typeof healthResponseSchema>;
  ```

- The package exports its TypeScript source directly (`"exports": "./src/index.ts"`). There is no
  build step: the API and the web app import the `.ts` file.
- Other packages depend on it with `"@transcendence/api-schemas": "workspace:*"`.
- Tests sit next to the code as `*.test.ts` and run with [Vitest](https://vitest.dev):

  ```bash
  pnpm --filter @transcendence/api-schemas test
  ```

## Why

- **One source of truth.** The API validates what it sends with the schema; the web app validates
  what it receives with the same schema. If one side changes a field, the other side fails to
  compile or fails its tests instead of breaking silently in the browser.
- **The subject requires validation on both the front end and the back end.** Sharing schemas
  gives us that without writing every rule twice.
- **It lets two people work in parallel.** Once a schema is merged, the person building the page
  and the person building the endpoint both know exactly what the data looks like.
