import { describe, expect, it } from "vitest";
import { Sandbox } from "./sandbox.ts";

const firstPlayer = (game: Sandbox) => game.snapshot().players[0];

describe("Sandbox", () => {
  it("spawns players in the centre and removes them when they leave", () => {
    const game = new Sandbox();
    game.onJoin(1);
    expect(firstPlayer(game)).toEqual({ id: 1, x: 400, y: 300 });
    game.onLeave(1);
    expect(game.snapshot().players).toEqual([]);
  });

  it("moves a player in its input direction at a fixed speed", () => {
    const game = new Sandbox();
    game.onJoin(1);
    expect(game.onInput(1, { x: 1, y: 0 })).toBe(true);
    game.update(0.5);
    expect(firstPlayer(game)?.x).toBeCloseTo(500);
    expect(firstPlayer(game)?.y).toBeCloseTo(300);
  });

  it("is not faster on a diagonal", () => {
    const game = new Sandbox();
    game.onJoin(1);
    game.onInput(1, { x: 1, y: 1 });
    game.update(0.5);
    const dot = firstPlayer(game);
    expect(Math.hypot((dot?.x ?? 0) - 400, (dot?.y ?? 0) - 300)).toBeCloseTo(100);
  });

  it("keeps players inside the arena", () => {
    const game = new Sandbox();
    game.onJoin(1);
    game.onInput(1, { x: -1, y: 0 });
    game.update(100);
    expect(firstPlayer(game)?.x).toBe(0);
  });

  it("rejects input that is not a valid direction", () => {
    const game = new Sandbox();
    game.onJoin(1);
    expect(game.onInput(1, [])).toBe(false);
    expect(game.onInput(1, { x: 1 })).toBe(false);
    expect(game.onInput(1, { x: "left", y: 0 })).toBe(false);
    expect(game.onInput(1, { x: Infinity, y: 0 })).toBe(false);
    expect(game.onInput(2, { x: 0, y: 0 })).toBe(false); // not in the game
  });
});
