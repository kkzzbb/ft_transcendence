import { describe, expect, it } from "vitest";
import { FixedStep } from "./fixedStep.ts";
import { Room } from "./room.ts";
import { createTicker } from "./ticker.ts";

describe("createTicker", () => {
  it("steps by the time that passed and publishes only when it stepped", () => {
    let time = 0;
    const updates: number[] = [];
    const broadcasts: string[] = [];
    const room = new Room(
      {
        onJoin() {},
        onLeave() {},
        onInput: () => true,
        update: (dt) => updates.push(dt),
        snapshot: () => ({}),
      },
      { send() {}, broadcast: (text) => broadcasts.push(text) },
    );
    const tick = createTicker(room, new FixedStep(0.25, 5), () => time);

    time = 0.125;
    tick();
    expect(updates).toEqual([]);
    expect(broadcasts).toEqual([]);

    time = 0.75;
    tick();
    expect(updates).toEqual([0.25, 0.25, 0.25]);
    expect(room.tick).toBe(3);
    expect(broadcasts).toHaveLength(1);
  });
});
