import { describe, expect, it } from "vitest";
import { readConfig } from "./config.ts";

describe("readConfig", () => {
  it("defaults to port 3000 and no database", () => {
    expect(readConfig({})).toEqual({ port: 3000, databaseUrl: undefined });
  });

  it("rejects a port that is not a number", () => {
    expect(() => readConfig({ PORT: "abc" })).toThrow(/PORT/);
  });

  it("reads a long enought JWT secret", () => {
    const secret = "x".repeat(32);
    expect(readConfig({ JWT_SECRET: secret }).jwtSecret).toBe(secret);
  });

  it("rejects a JWT secret shorter than 32 characters", () => {
    expect(() => readConfig({ JWT_SECRET: "short" })).toThrow(/JWT_SECRET/);
  });

  it("reads a long enough internal secret", () => {
    const secret = "x".repeat(32);
    expect(readConfig({ INTERNAL_SECRET: secret }).internalSecret).toBe(secret);
  });

  it("rejects an internal secret shorter than 32 characters", () => {
    expect(() => readConfig({ INTERNAL_SECRET: "short" })).toThrow(/INTERNAL_SECRET/);
  });
});
