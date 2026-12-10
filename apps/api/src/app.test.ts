import type { INestApplication } from "@nestjs/common";
import { afterEach, describe, expect, it } from "vitest";
import { healthResponseSchema } from "@transcendence/api-schemas";
import { createApp } from "./app.ts";
import type { AppDeps } from "./deps.ts";

let app: INestApplication | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

async function get(deps: AppDeps, path: string): Promise<Response> {
  app = await createApp(deps);
  await app.listen(0, "127.0.0.1");
  return fetch(`${await app.getUrl()}${path}`);
}

const dbUp: AppDeps = { db: undefined, isDatabaseUp: () => Promise.resolve(true) };

describe("GET /api/health", () => {
  it("reports the database as up when it answers", async () => {
    const res = await get(dbUp, "/api/health");
    expect(res.status).toBe(200);
    expect(healthResponseSchema.parse(await res.json())).toEqual({ status: "ok", db: "up" });
  });

  it("reports the database as down when the check fails", async () => {
    const res = await get(
      { db: undefined, isDatabaseUp: () => Promise.reject(new Error("no db")) },
      "/api/health",
    );
    expect(healthResponseSchema.parse(await res.json())).toEqual({ status: "ok", db: "down" });
  });
});

describe("app setup", () => {
  it("serves routes only under /api", async () => {
    const res = await get(dbUp, "/health");
    expect(res.status).toBe(404);
  });

  it("does not advertise Express", async () => {
    const res = await get(dbUp, "/api/health");
    expect(res.headers.get("x-powered-by")).toBeNull();
  });
});
