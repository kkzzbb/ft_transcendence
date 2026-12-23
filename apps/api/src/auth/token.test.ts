import { describe, expect, it } from "vitest";
import { createToken, sessionSeconds, verifyToken } from "./token.ts";

const secret = "a-test-secret-that-is-long-enough-32+";
const hive = { id: "adaacc38-7691-44b7-a65d-ea3150723196", username: "hive" };
const now = new Date("2026-12-21T12:00:00.000Z");

describe("login token", () => {
  it("gives back the same user it was made for", async () => {
    const token = await createToken(hive, secret, now);
    expect(await verifyToken(token, secret, now)).toEqual(hive);
  });

  it("rejects a token signed with another secret", async () => {
    const token = await createToken(hive, "another-secret-that-is-long-enough-32+", now);
    expect(await verifyToken(token, secret, now)).toBeUndefined();
  });

  it("accepts a token until it expires, then rejects it", async () => {
    const token = await createToken(hive, secret, now);
    const almost = new Date(now.getTime() + (sessionSeconds - 60) * 1000);
    const after = new Date(now.getTime() + (sessionSeconds + 60) * 1000);
    expect(await verifyToken(token, secret, almost)).toEqual(hive);
    expect(await verifyToken(token, secret, after)).toBeUndefined();
  });

  it("rejects a token whose payload was changed", async () => {
    const parts = (await createToken(hive, secret, now)).split(".");
    parts[1] = Buffer.from(JSON.stringify({ sub: "someone-else", username: "admin" })).toString(
      "base64url",
    );
    expect(await verifyToken(parts.join("."), secret, now)).toBeUndefined();
  });

  it("rejects garbage", async () => {
    expect(await verifyToken("not.a.token", secret, now)).toBeUndefined();
    expect(await verifyToken("", secret, now)).toBeUndefined();
  });
});
