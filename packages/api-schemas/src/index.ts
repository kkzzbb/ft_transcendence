import { z } from "zod";

/** GET /api/health */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  /** Whether the API can reach the database right now. */
  db: z.enum(["up", "down"]),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
