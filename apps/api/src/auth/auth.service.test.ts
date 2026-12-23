import {
  ConflictException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import type { Database } from "../database.ts";
import { APP_DEPS, type AppDeps } from "../deps.ts";
import { AuthService } from "./auth.service.ts";
import { verifyPassword } from "./password.ts";
import { verifyToken } from "./token.ts";
import { fakeDb, type StoredUser } from "./fakeDb.ts";

const secret = "a-test-secret-that-is-long-enough-32+";

async function serviceWith(
  db: Database | undefined,
  overrides: Partial<AppDeps> = {},
): Promise<AuthService> {
  const deps: AppDeps = {
    db,
    jwtSecret: secret,
    isDatabaseUp: () => Promise.resolve(true),
    ...overrides,
  };
  const moduleRef = await Test.createTestingModule({
    providers: [AuthService, { provide: APP_DEPS, useValue: deps }],
  }).compile();
  return moduleRef.get(AuthService);
}

const hive = { username: "hive", email: "hive@example.com", password: "helsinki" };

describe("AuthService.signup", () => {
  it("creates the user, stores only a hash and returns no hash", async () => {
    const users: StoredUser[] = [];
    const auth = await serviceWith(fakeDb(users));

    const user = await auth.signup(hive);

    expect(user).toEqual({
      id: "3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b",
      username: "hive",
      email: "hive@example.com",
      createdAt: "2026-12-18T14:17:28.000Z",
    });
    expect(users[0]?.passwordHash).not.toBe("helsinki");
    expect(await verifyPassword(users[0]?.passwordHash ?? "", "helsinki")).toBe(true);
  });

  it("refuses a taken username", async () => {
    const auth = await serviceWith(fakeDb([]));
    await auth.signup(hive);
    await expect(auth.signup({ ...hive, email: "other@example.com" })).rejects.toThrow(
      new ConflictException("Username is already taken"),
    );
  });

  it("refuses a taken email", async () => {
    const auth = await serviceWith(fakeDb([]));
    await auth.signup(hive);
    await expect(auth.signup({ ...hive, username: "other" })).rejects.toThrow(
      new ConflictException("Email is already in use"),
    );
  });

  it("says the database is unavailable when there is none", async () => {
    const auth = await serviceWith(undefined);
    await expect(auth.signup(hive)).rejects.toThrow(ServiceUnavailableException);
  });
});

describe("AuthService.login", () => {
  async function serviceWithHive(): Promise<AuthService> {
    const auth = await serviceWith(fakeDb([]));
    await auth.signup(hive);
    return auth;
  }

  it("logs in with the username and gives a token for that user", async () => {
    const auth = await serviceWithHive();
    const { user, token } = await auth.login({ login: "hive", password: "helsinki" });

    expect(user.username).toBe("hive");
    expect(user).not.toHaveProperty("passwordHash");
    expect(await verifyToken(token, secret)).toEqual({ id: user.id, username: "hive" });
  });

  it("logs in with the email too", async () => {
    const auth = await serviceWithHive();
    const { user } = await auth.login({ login: "hive@example.com", password: "helsinki" });
    expect(user.username).toBe("hive");
  });

  it("gives the same 401 for a wrong password and an unknown user", async () => {
    const auth = await serviceWithHive();
    const wrong = new UnauthorizedException("Wrong login or password");
    await expect(auth.login({ login: "hive", password: "stockholm" })).rejects.toThrow(wrong);
    await expect(auth.login({ login: "nobody", password: "helsinki" })).rejects.toThrow(wrong);
  });

  it("says login is unavailable without a JWT secret", async () => {
    const users: StoredUser[] = [];
    await (await serviceWith(fakeDb(users))).signup(hive);
    const auth = await serviceWith(fakeDb(users), { jwtSecret: undefined });
    await expect(auth.login({ login: "hive", password: "helsinki" })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
