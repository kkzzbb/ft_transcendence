import { describe, expect, it } from "vitest";
import {
  healthResponseSchema,
  loginRequestSchema,
  signupRequestSchema,
  userSchema,
} from "./index.ts";

describe("healthResponseSchema", () => {
  it("accepts a healthy response", () => {
    expect(healthResponseSchema.parse({ status: "ok", db: "up" })).toEqual({
      status: "ok",
      db: "up",
    });
  });

  it("rejects an unknown database state", () => {
    expect(healthResponseSchema.safeParse({ status: "ok", db: "maybe" }).success).toBe(false);
  });
});

describe("signupRequestSchema", () => {
  const valid = { username: "hive", email: "hive@example.com", password: "helsinki" };

  it("accepts a valid sign-up", () => {
    expect(signupRequestSchema.parse(valid)).toEqual(valid);
  });

  it.each([
    ["a too short username", { ...valid, username: "ab" }],
    ["a too long username", { ...valid, username: "a".repeat(21) }],
    ["an @ in the username", { ...valid, username: "jin@home" }],
    ["a bad email", { ...valid, email: "not-an-email" }],
    ["a too short password", { ...valid, password: "1234567" }],
    ["a too long password", { ...valid, password: "a".repeat(129) }],
  ])("rejects %s", (_, body) => {
    expect(signupRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe("loginRequestSchema", () => {
  it("accepts a username or an email as login", () => {
    expect(loginRequestSchema.safeParse({ login: "hive", password: "x" }).success).toBe(true);
    expect(loginRequestSchema.safeParse({ login: "hive@example.com", password: "x" }).success).toBe(
      true,
    );
  });

  it("rejects an empty login or password", () => {
    expect(loginRequestSchema.safeParse({ login: "", password: "x" }).success).toBe(false);
    expect(loginRequestSchema.safeParse({ login: "jin", password: "" }).success).toBe(false);
  });
});

describe("userSchema", () => {
  const user = {
    id: "3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b",
    username: "hive-42",
    email: "hive@example.com",
    createdAt: "2026-12-18T14:17:28.000Z",
  };

  it("accepts a user", () => {
    expect(userSchema.parse(user)).toEqual(user);
  });

  it("strips the password hash if it is ever passed in", () => {
    expect(userSchema.parse({ ...user, passwordHash: "secret" })).not.toHaveProperty(
      "passwordHash",
    );
  });
});
