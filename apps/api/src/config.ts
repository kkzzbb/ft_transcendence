/** Reads settings from environment variables. Called once, in main.ts. */
export interface Config {
  port: number;
  databaseUrl: string | undefined;
}

export function readConfig(env: NodeJS.ProcessEnv): Config {
  const port = Number(env.PORT ?? "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be a port number, got "${env.PORT ?? ""}"`);
  }
  return { port, databaseUrl: env.DATABASE_URL };
}
