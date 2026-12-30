/** Reads settings from environment variables. Called once, in main.ts. */
export interface Config {
  port: number;
  databaseUrl: string | undefined;
  jwtSecret: string | undefined;
  internalSecret: string | undefined;
}

export function readConfig(env: NodeJS.ProcessEnv): Config {
  const port = Number(env.PORT ?? "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be a port number, got "${env.PORT ?? ""}"`);
  }
  return {
    port,
    databaseUrl: env.DATABASE_URL,
    jwtSecret: readSecret(env, "JWT_SECRET"),
    internalSecret: readSecret(env, "INTERNAL_SECRET"),
  };
}

/** A secret may be missing (its feature is then off), but never short enough to guess. */
function readSecret(env: NodeJS.ProcessEnv, name: string): string | undefined {
  const secret = env[name];
  if (secret !== undefined && secret.length < 32) {
    throw new Error(`${name} must be at least 32 characters`);
  }
  return secret;
}
