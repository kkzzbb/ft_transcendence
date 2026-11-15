import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { healthResponseSchema } from "@sauna/api-schemas";
import { createApp, type AppDeps } from "./app.ts";

let close: (() => void) | undefined;
afterEach(() => close?.());

async function getHealth(deps: AppDeps): Promise<unknown> {
  const server = createApp(deps).listen(0);
  close = () => server.close();
  const { port } = server.address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${String(port)}/api/health`);
  expect(res.status).toBe(200);
  return res.json();
}

describe("GET /api/health", () => {
  it("reports the database as up when it answers", async () => {
    const body = await getHealth({ isDatabaseUp: () => Promise.resolve(true) });
    expect(healthResponseSchema.parse(body)).toEqual({ status: "ok", db: "up" });
  });

  it("reports the database as down when the check fails", async () => {
    const body = await getHealth({ isDatabaseUp: () => Promise.reject(new Error("no db")) });
    expect(healthResponseSchema.parse(body)).toEqual({ status: "ok", db: "down" });
  });
});
