import { describe, expect, it } from "vitest";
import { readConfig } from "./config.ts";

describe("readConfig", () => {
  it("defaults to port 3000 and no database", () => {
    expect(readConfig({})).toEqual({ port: 3000, databaseUrl: undefined });
  });

  it("rejects a port that is not a number", () => {
    expect(() => readConfig({ PORT: "abc" })).toThrow(/PORT/);
  });
});
