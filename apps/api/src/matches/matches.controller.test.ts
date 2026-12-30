import type { INestApplication } from "@nestjs/common";
import type { SaveMatchRequest } from "@transcendence/api-schemas";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.ts";
import type { Database } from "../database.ts";
import { Prisma } from "../generated/prisma/client.ts";

const secret = "a-test-internal-secret-long-enough-32+";
const white = "3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b";
const black = "adaacc38-7691-44b7-a65d-ea3150723196";
const match: SaveMatchRequest = {
  id: "0b9f6c1a-2d3e-4f5a-8b6c-7d8e9f0a1b2c",
  whiteId: white,
  blackId: black,
  result: "white",
  reason: "checkmate",
  initialMs: 900_000,
  incrementMs: 0,
  pgn: "1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0",
  startedAt: "2026-12-28T17:00:00.000Z",
  endedAt: "2026-12-28T17:05:00.000Z",
};

/** Just enough of Prisma's `db.match`: skips known ids and refuses unknown players. */
function fakeDb(saved: SaveMatchRequest[]): Database {
  const createMany = ({ data }: { data: SaveMatchRequest[] }) => {
    for (const row of data) {
      if (![row.whiteId, row.blackId].every((id) => id === white || id === black)) {
        const info = { code: "P2003", clientVersion: "test" };
        return Promise.reject(new Prisma.PrismaClientKnownRequestError("no such user", info));
      }
      if (!saved.some((m) => m.id === row.id)) saved.push(row);
    }
    return Promise.resolve();
  };
  return { match: { createMany } } as unknown as Database;
}

let app: INestApplication;
let saved: SaveMatchRequest[];

async function start(internalSecret: string | undefined): Promise<void> {
  saved = [];
  app = await createApp({
    db: fakeDb(saved),
    internalSecret,
    isDatabaseUp: () => Promise.resolve(true),
  });
  await app.listen(0, "127.0.0.1");
}

async function post(
  body: unknown,
  headers: Record<string, string> = { "x-internal-secret": secret },
  path = "/internal/matches",
): Promise<Response> {
  return fetch(`${await app.getUrl()}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

describe("POST /internal/matches", () => {
  beforeEach(() => start(secret));
  afterEach(() => app.close());

  it("saves a match sent with the right secret", async () => {
    expect((await post(match)).status).toBe(201);
    expect(saved).toEqual([match]);
  });

  it("saves a match only once when it is sent again", async () => {
    await post(match);
    expect((await post(match)).status).toBe(201);
    expect(saved).toHaveLength(1);
  });

  it("answers 401 and saves nothing for a wrong or missing secret", async () => {
    expect((await post(match, { "x-internal-secret": "wrong" })).status).toBe(401);
    expect((await post(match, {})).status).toBe(401);
    expect(saved).toEqual([]);
  });

  it("answers 400 with the reason for a bad body", async () => {
    const res = await post({ ...match, result: "nobody" });
    expect(res.status).toBe(400);
    const { message } = (await res.json()) as { message: string[] };
    expect(message).toHaveLength(1);
    expect(message[0]).toMatch(/^result: /);
  });

  it("answers 400 for a player who does not exist", async () => {
    const res = await post({ ...match, blackId: "00000000-0000-4000-8000-000000000000" });
    expect(res.status).toBe(400);
  });

  it("does not exist under /api, the part nginx forwards", async () => {
    expect((await post(match, undefined, "/api/internal/matches")).status).toBe(404);
  });
});

describe("POST /internal/matches without INTERNAL_SECRET set", () => {
  beforeEach(() => start(undefined));
  afterEach(() => app.close());

  it("refuses every request", async () => {
    expect((await post(match)).status).toBe(503);
    expect(saved).toEqual([]);
  });
});
