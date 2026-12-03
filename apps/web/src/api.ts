import { healthResponseSchema, type HealthResponse } from "@transcendence/api-schemas";

/** GET /api/health, checked against the shared schema. Throws if the API is unreachable. */
export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const res = await fetch("/api/health", { signal: signal ?? null });
  if (!res.ok) throw new Error(`GET /api/health: HTTP ${String(res.status)}`);
  return healthResponseSchema.parse(await res.json());
}
