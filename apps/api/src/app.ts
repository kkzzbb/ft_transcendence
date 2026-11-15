import express, { type Express } from "express";
import { healthResponseSchema } from "@sauna/api-schemas";

/** Everything the app needs from the outside world. Tests pass fakes. */
export interface AppDeps {
  /** Resolves to true when the database answers. */
  isDatabaseUp: () => Promise<boolean>;
}

export function createApp(deps: AppDeps): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", async (_req, res) => {
    const up = await deps.isDatabaseUp().catch(() => false);
    res.json(healthResponseSchema.parse({ status: "ok", db: up ? "up" : "down" }));
  });

  return app;
}
