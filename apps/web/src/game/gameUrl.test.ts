import { describe, expect, it } from "vitest";
import { gameUrl } from "./gameUrl.ts";

describe("gameUrl", () => {
  it("uses wss behind HTTPS and ws otherwise", () => {
    expect(gameUrl({ protocol: "https:", host: "localhost:8443" })).toBe(
      "wss://localhost:8443/game",
    );
    expect(gameUrl({ protocol: "http:", host: "localhost:5173" })).toBe("ws://localhost:5173/game");
  });
});
