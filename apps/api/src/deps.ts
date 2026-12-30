import type { Database } from "./database.ts";

/** Everything the API needs from the outside world. `main.ts` builds the real ones; tests pass fakes */
export interface AppDeps {
  /** The Prisma client, or undefined when no DATABASE_URL is set. */
  db: Database | undefined;
  /** Resolves to true when the database answers. */
  isDatabaseUp: () => Promise<boolean>;
  jwtSecret?: string;
  /** Shared with the game server; proves that an /internal request comes from it. */
  internalSecret?: string;
}

/** Injection token for `AppDeps`. A Symbol, because an interface does not exist at runtime. */
export const APP_DEPS = Symbol("AppDeps");
