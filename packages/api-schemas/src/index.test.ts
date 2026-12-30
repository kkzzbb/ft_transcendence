import { describe, expect, it } from "vitest";
import {
  healthResponseSchema,
  loginRequestSchema,
  saveMatchRequestSchema,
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

describe("saveMatchRequestSchema", () => {
  const valid = {
    id: "0b9f6c1a-2d3e-4f5a-8b6c-7d8e9f0a1b2c",
    whiteId: "3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b",
    blackId: "adaacc38-7691-44b7-a65d-ea3150723196",
    result: "white",
    reason: "checkmate",
    initialMs: 900_000,
    incrementMs: 0,
    pgn: "1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0",
    startedAt: "2026-12-28T17:00:00.000Z",
    endedAt: "2026-12-28T17:05:00.000Z",
  };

  it("accepts a finished game", () => {
    expect(saveMatchRequestSchema.parse(valid)).toEqual(valid);
  });

  it("accepts a game without moves", () => {
    const body = { ...valid, reason: "resign", pgn: "" };
    expect(saveMatchRequestSchema.safeParse(body).success).toBe(true);
  });

  it.each([
    ["a missing id", { ...valid, id: undefined }],
    ["a player id that is not a uuid", { ...valid, whiteId: "1" }],
    ["an unknown result", { ...valid, result: "nobody" }],
    ["an unknown reason", { ...valid, reason: "bored" }],
    ["a starting clock of zero", { ...valid, initialMs: 0 }],
    ["a negative increment", { ...valid, incrementMs: -1 }],
    ["a date that is not ISO", { ...valid, endedAt: "yesterday" }],
  ])("rejects %s", (_, body) => {
    expect(saveMatchRequestSchema.safeParse(body).success).toBe(false);
  });
});
