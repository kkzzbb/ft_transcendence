/** Reads settings from environment variables. Called once, in main.ts. */
export interface Config {
  port: number;
  databaseUrl: string | undefined;
  jwtSecret: string | undefined;
}

export function readConfig(env: NodeJS.ProcessEnv): Config {
  const port = Number(env.PORT ?? "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be a port number, got "${env.PORT ?? ""}"`);
  }
  const jwtSecret = env.JWT_SECRET;
  if (jwtSecret !== undefined && jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }
  return { port, databaseUrl: env.DATABASE_URL, jwtSecret };
}
