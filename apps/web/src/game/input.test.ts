import { describe, expect, it } from "vitest";
import { directionFromKeys, isGameKey } from "./input.ts";

describe("directionFromKeys", () => {
  it("is still when nothing is held", () => {
    expect(directionFromKeys(new Set())).toEqual({ x: 0, y: 0 });
  });

  it("combines keys into a diagonal", () => {
    expect(directionFromKeys(new Set(["KeyW", "ArrowRight"]))).toEqual({ x: 1, y: -1 });
  });

  it("cancels out opposite keys and ignores other keys", () => {
    expect(directionFromKeys(new Set(["KeyA", "KeyD", "Space"]))).toEqual({ x: 0, y: 0 });
  });
});

describe("isGameKey", () => {
  it("knows which keys belong to the game", () => {
    expect(isGameKey("ArrowUp")).toBe(true);
    expect(isGameKey("Space")).toBe(false);
  });
});
