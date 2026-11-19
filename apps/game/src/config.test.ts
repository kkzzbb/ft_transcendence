import { describe, expect, it } from "vitest";
import { readConfig } from "./config.ts";

describe("readConfig", () => {
  it("uses defaults when nothing is set", () => {
    expect(readConfig({})).toEqual({ port: 4000, tickRate: 30 });
  });

  it("reads the port and tick rate", () => {
    expect(readConfig({ GAME_PORT: "5000", GAME_TICK_RATE: "60" })).toEqual({
      port: 5000,
      tickRate: 60,
    });
  });

  it("rejects values that are not valid", () => {
    for (const env of [
      { GAME_PORT: "abc" },
      { GAME_PORT: "80x" },
      { GAME_PORT: "" },
      { GAME_PORT: "70000" },
      { GAME_TICK_RATE: "0" },
      { GAME_TICK_RATE: "1.5" },
    ]) {
      expect(() => readConfig(env)).toThrow(/GAME_/);
    }
  });
});
