import { ConflictException, ServiceUnavailableException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import type { Database } from "../database.ts";
import { APP_DEPS, type AppDeps } from "../deps.ts";
import { AuthService } from "./auth.service.ts";
import { verifyPassword } from "./password.ts";

interface StoredUser {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

/** Just enough of Prisma's `db.user` for signup, backed by an array. */
function fakeDb(users: StoredUser[]): Database {
  const db = {
    user: {
      findFirst: ({ where }: { where: { OR: { username?: string; email?: string }[] } }) =>
        Promise.resolve(
          users.find((u) =>
            where.OR.some((c) => c.username === u.username || c.email === u.email),
          ) ?? null,
        ),
      create: ({ data }: { data: Omit<StoredUser, "id" | "createdAt"> }) => {
        const user = {
          ...data,
          id: "3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b",
          createdAt: new Date("2026-12-18T14:17:28.000Z"),
        };
        users.push(user);
        return Promise.resolve(user);
      },
    },
  };
  return db as unknown as Database;
}

async function serviceWith(db: Database | undefined): Promise<AuthService> {
  const deps: AppDeps = { db, isDatabaseUp: () => Promise.resolve(true) };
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
