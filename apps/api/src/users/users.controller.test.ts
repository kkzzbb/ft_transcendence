import type { INestApplication } from "@nestjs/common";
import { afterEach, describe, expect, it } from "vitest";
import { userSchema } from "@transcendence/api-schemas";
import { createApp } from "../app.ts";
import { fakeDb } from "../auth/fakeDb.ts";
import { createToken } from "../auth/token.ts";
import type { AppDeps } from "../deps.ts";

let app: INestApplication | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

const secret = "a-test-secret-that-is-long-enough-32+";
const hive = { id: "adaacc38-7691-44b7-a65d-ea3150723196", username: "hive" };

const deps: AppDeps = {
  db: fakeDb([
    {
      ...hive,
      email: "hive@example.com",
      passwordHash: "not-used-here",
      createdAt: new Date("2026-12-21T14:19:56.000Z"),
    },
  ]),
  jwtSecret: secret,
  isDatabaseUp: () => Promise.resolve(true),
};

async function getMe(cookie?: string): Promise<Response> {
  app = await createApp(deps);
  await app.listen(0, "127.0.0.1");
  return fetch(`${await app.getUrl()}/api/users/me`, {
    headers: cookie === undefined ? {} : { cookie },
  });
}

describe("GET /api/users/me", () => {
  it("returns the logged-in user, without the hash", async () => {
    const res = await getMe(`session=${await createToken(hive, secret)}`);
    expect(res.status).toBe(200);
    const body: unknown = await res.json();
    expect(userSchema.parse(body).username).toBe("hive");
    expect(body).not.toHaveProperty("passwordHash");
  });

  it("answers 401 without a cookie", async () => {
    expect((await getMe()).status).toBe(401);
  });

  it("answers 401 for a token signed with another secret", async () => {
    const forged = await createToken(hive, "another-secret-that-is-long-enough-32+");
    expect((await getMe(`session=${forged}`)).status).toBe(401);
  });

  it("answers 401 for a valid token of a user who no longer exists", async () => {
    const ghost = await createToken(
      { id: "00000000-0000-4000-8000-000000000000", username: "ghost" },
      secret,
    );
    expect((await getMe(`session=${ghost}`)).status).toBe(401);
  });
});
