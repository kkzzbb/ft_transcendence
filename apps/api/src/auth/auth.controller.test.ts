import type { INestApplication } from "@nestjs/common";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../app.ts";
import type { AppDeps } from "../deps.ts";
import { userSchema } from "@transcendence/api-schemas";
import { fakeDb } from "./fakeDb.ts";
import { hashPassword } from "./password.ts";

let app: INestApplication | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

const noDb: AppDeps = { db: undefined, isDatabaseUp: () => Promise.resolve(false) };

async function post(deps: AppDeps, path: string, body: unknown): Promise<Response> {
  app = await createApp(deps);
  await app.listen(0, "127.0.0.1");
  return fetch(`${await app.getUrl()}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/auth/signup", () => {
  it("answers 400 with the reasons for a bad body", async () => {
    const res = await post(noDb, "/api/auth/signup", {
      username: "x",
      email: "nope",
      password: "1",
    });
    expect(res.status).toBe(400);
    const { message } = (await res.json()) as { message: string[] };
    expect(message).toHaveLength(3); // username, email and password are all wrong
  });

  it("reaches the service for a valid body (503 here: no database)", async () => {
    const res = await post(noDb, "/api/auth/signup", {
      username: "hive",
      email: "hive@example.com",
      password: "helsinki",
    });
    expect(res.status).toBe(503);
  });
});

describe("POST /api/auth/login", () => {
  async function depsWithHive(): Promise<AppDeps> {
    const users = [
      {
        id: "adaacc38-7691-44b7-a65d-ea3150723196",
        username: "hive",
        email: "hive@example.com",
        passwordHash: await hashPassword("helsinki"),
        createdAt: new Date("2026-12-21T14:19:56.000Z"),
      },
    ];
    return {
      db: fakeDb(users),
      jwtSecret: "a-test-secret-that-is-long-enough-32+",
      isDatabaseUp: () => Promise.resolve(true),
    };
  }

  it("answers 200 with the user and sets a safe session cookie", async () => {
    const res = await post(await depsWithHive(), "/api/auth/login", {
      login: "hive",
      password: "helsinki",
    });

    expect(res.status).toBe(200);
    expect(userSchema.parse(await res.json()).username).toBe("hive");

    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^session=ey/); // a JWT always starts with "ey"
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=604800");
  });

  it("answers 401 and sets no cookie for a wrong password", async () => {
    const res = await post(await depsWithHive(), "/api/auth/login", {
      login: "hive",
      password: "stockholm",
    });
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("answers 400 for an empty login", async () => {
    const res = await post(noDb, "/api/auth/login", { login: "", password: "" });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/logout", () => {
  it("answers 204 and tells the browser to delete the session cookie", async () => {
    const res = await post(noDb, "/api/auth/logout", {});
    expect(res.status).toBe(204);

    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^session=;/); // empty value
    expect(cookie).toContain("Expires=Thu, 01 Jan 1970"); // in the past, so the browser drops it
    expect(cookie).toContain("Path=/"); // same path as at login
  });
});
