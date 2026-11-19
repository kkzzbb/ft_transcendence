/** Reads settings from environment variables. Called once, in main.ts. */
export interface Config {
  port: number;
  /** Simulation steps per second. */
  tickRate: number;
}

function readInt(
  env: NodeJS.ProcessEnv,
  name: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw = env[name];
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || value < min || value > max) {
    throw new Error(
      `${name} must be a whole number from ${String(min)} to ${String(max)}, got "${raw}"`,
    );
  }
  return value;
}

export function readConfig(env: NodeJS.ProcessEnv): Config {
  return {
    port: readInt(env, "GAME_PORT", 4000, 1, 65535),
    tickRate: readInt(env, "GAME_TICK_RATE", 30, 1, 240),
  };
}
