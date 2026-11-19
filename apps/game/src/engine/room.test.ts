import { describe, expect, it } from "vitest";
import type { Game, PlayerId } from "./game.ts";
import { Room, type Outbox } from "./room.ts";

class FakeOutbox implements Outbox {
  sent: [PlayerId, unknown][] = [];
  broadcasts: unknown[] = [];
  send(player: PlayerId, text: string) {
    this.sent.push([player, JSON.parse(text)]);
  }
  broadcast(text: string) {
    this.broadcasts.push(JSON.parse(text));
  }
}

/** Records what the room calls; accepts input only if it is `{ ok: true }`. */
class FakeGame implements Game {
  log: string[] = [];
  onJoin(player: PlayerId) {
    this.log.push(`join ${String(player)}`);
  }
  onLeave(player: PlayerId) {
    this.log.push(`leave ${String(player)}`);
  }
  onInput(player: PlayerId, input: unknown) {
    this.log.push(`input ${String(player)}`);
    return typeof input === "object" && input !== null && "ok" in input && input.ok === true;
  }
  update() {
    this.log.push("update");
  }
  snapshot() {
    return { hello: "world" };
  }
}

function setup() {
  const game = new FakeGame();
  const outbox = new FakeOutbox();
  return { game, outbox, room: new Room(game, outbox) };
}

describe("Room", () => {
  it("welcomes a joining player and tells the game about leaves", () => {
    const { game, outbox, room } = setup();
    room.join(7);
    room.leave(7);
    expect(game.log).toEqual(["join 7", "leave 7"]);
    expect(outbox.sent).toEqual([[7, { type: "welcome", player: 7 }]]);
  });

  it("passes input to the game and reports rejected input", () => {
    const { game, outbox, room } = setup();
    room.message(1, '{"type":"input","data":{"ok":true}}');
    expect(outbox.sent).toEqual([]);
    room.message(1, '{"type":"input","data":{}}');
    expect(outbox.sent).toEqual([[1, { type: "error", message: "invalid input" }]]);
    expect(game.log).toEqual(["input 1", "input 1"]);
  });

  it("answers malformed and oversized messages with an error and does not call the game", () => {
    const { game, outbox, room } = setup();
    for (const text of ["not json", "[1,2]", '{"type":3}', '{"type":"dance"}', " ".repeat(5000)]) {
      room.message(1, text);
    }
    expect(outbox.sent).toHaveLength(5);
    expect(outbox.sent.every(([, message]) => (message as { type: string }).type === "error")).toBe(
      true,
    );
    expect(game.log).toEqual([]);
  });

  it("counts ticks and broadcasts the snapshot", () => {
    const { outbox, room } = setup();
    room.step(0.1);
    room.step(0.1);
    room.publish();
    expect(room.tick).toBe(2);
    expect(outbox.broadcasts).toEqual([{ type: "state", tick: 2, state: { hello: "world" } }]);
  });
});
