import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password.ts";

describe("password", () => {
  it("hashes with Argon2id and never returns the password itself", async () => {
    const hash = await hashPassword("correct one");
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(hash).not.toContain("correct one");
  });

  it("gives a different hash each time (random salt)", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("verifies the right password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct one");
    expect(await verifyPassword(hash, "correct one")).toBe(true);
    expect(await verifyPassword(hash, "wrong one")).toBe(false);
  });

  it("returns false instead of throwing for a broken hash", async () => {
    expect(await verifyPassword("not-a-hash", "anything")).toBe(false);
  });
});
