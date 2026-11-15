import { describe, expect, it } from "vitest";
import { healthResponseSchema } from "./index.ts";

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
