import type { Database } from "../database.ts";

export interface StoredUser {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

/** Just enough of Prisma's `db.user` for signup, backed by an array. */
export function fakeDb(users: StoredUser[]): Database {
  const db = {
    user: {
      findFirst: ({ where }: { where: { OR: { username?: string; email?: string }[] } }) =>
        Promise.resolve(
          users.find((u) =>
            where.OR.some((c) => c.username === u.username || c.email === u.email),
          ) ?? null,
        ),
      findUnique: ({ where }: { where: { id?: string; username?: string; email?: string } }) =>
        Promise.resolve(
          users.find(
            (u) =>
              (where.id !== undefined && u.id === where.id) ||
              (where.username !== undefined && u.username === where.username) ||
              (where.email !== undefined && u.email === where.email),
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
