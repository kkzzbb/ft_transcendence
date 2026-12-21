import type { INestApplication } from "@nestjs/common";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../app.ts";
import type { AppDeps } from "../deps.ts";

let app: INestApplication | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

const noDb: AppDeps = { db: undefined, isDatabaseUp: () => Promise.resolve(false) };

async function post(path: string, body: unknown): Promise<Response> {
  app = await createApp(noDb);
  await app.listen(0, "127.0.0.1");
  return fetch(`${await app.getUrl()}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/auth/signup", () => {
  it("answers 400 with the reasons for a bad body", async () => {
    const res = await post("/api/auth/signup", { username: "x", email: "nope", password: "1" });
    expect(res.status).toBe(400);
    const { message } = (await res.json()) as { message: string[] };
    expect(message).toHaveLength(3); // username, email and password are all wrong
  });

  it("reaches the service for a valid body (503 here: no database)", async () => {
    const res = await post("/api/auth/signup", {
      username: "hive",
      email: "hive@example.com",
      password: "helsinki",
    });
    expect(res.status).toBe(503);
  });
});
