import { describe, expect, it } from "vitest";
import {
  chessStateSchema,
  encodeClientMessage,
  inputMessage,
  parseServerMessage,
  type ChessState,
  type ServerMessage,
} from "@transcendence/game-protocol";
import { ChessGame, type ChessGameOptions } from "../games/chess.ts";
import { FixedStep } from "./fixedStep.ts";
import type { PlayerId } from "./game.ts";
import { Lobby, type Sender } from "./lobby.ts";
import { createTicker } from "./ticker.ts";

class FakeSender implements Sender {
  readonly messages = new Map<PlayerId, ServerMessage[]>();

  send(player: PlayerId, text: string): void {
    const parsed = parseServerMessage(text);
    if (!parsed) throw new Error(`Lobby sent invalid server message: ${text}`);
    const list = this.messages.get(player) ?? [];
    list.push(parsed);
    this.messages.set(player, list);
  }

  forPlayer(player: PlayerId): ServerMessage[] {
    return this.messages.get(player) ?? [];
  }

  lastState(player: PlayerId): ChessState | undefined {
    const states = this.forPlayer(player).filter((m) => m.type === "state");
    const last = states[states.length - 1];
    return last ? chessStateSchema.parse(last.state) : undefined;
  }

  clear(): void {
    this.messages.clear();
  }
}

function setup(options?: { gameOptions?: ChessGameOptions; random?: () => number }) {
  const sender = new FakeSender();
  const lobby = new Lobby({
    createGame: () => new ChessGame(options?.gameOptions),
    sender,
    random: options?.random ?? (() => 0),
  });
  return { sender, lobby };
}

const joinQueue = encodeClientMessage({ type: "queue_join" });
const leaveQueue = encodeClientMessage({ type: "queue_leave" });

describe("Lobby", () => {
  it("welcomes players and pairs the first two waiting players in order", () => {
    const { sender, lobby } = setup({ random: () => 0 });

    lobby.join(1);
    lobby.join(2);
    expect(sender.forPlayer(1)).toEqual([{ type: "welcome", player: 1 }]);
    expect(sender.forPlayer(2)).toEqual([{ type: "welcome", player: 2 }]);

    lobby.message(1, joinQueue);
    expect(lobby.queueSize).toBe(1);
    expect(lobby.roomCount).toBe(0);
    expect(sender.forPlayer(1)).toContainEqual({ type: "queue_joined" });

    lobby.message(2, joinQueue);
    expect(lobby.queueSize).toBe(0);
    expect(lobby.roomCount).toBe(1);
    expect(sender.forPlayer(1)).toContainEqual({ type: "matched", gameId: "game-1", color: "w" });
    expect(sender.forPlayer(2)).toContainEqual({ type: "matched", gameId: "game-1", color: "b" });

    const initial = sender.lastState(1);
    expect(initial?.status).toBe("playing");
    expect(initial?.players).toEqual({ white: 1, black: 2 });
  });

  it("can assign the second queued player to white based on the random coin flip", () => {
    const { sender, lobby } = setup({ random: () => 0.9 });

    lobby.join(1);
    lobby.join(2);
    lobby.message(1, joinQueue);
    lobby.message(2, joinQueue);

    expect(sender.forPlayer(1)).toContainEqual({ type: "matched", gameId: "game-1", color: "b" });
    expect(sender.forPlayer(2)).toContainEqual({ type: "matched", gameId: "game-1", color: "w" });
    expect(sender.lastState(1)?.players).toEqual({ white: 2, black: 1 });
  });

  it("removes players from the queue on queue_leave or disconnect", () => {
    const { sender, lobby } = setup();

    lobby.join(1);
    lobby.join(2);
    lobby.join(3);

    lobby.message(1, joinQueue);
    lobby.message(1, leaveQueue);
    expect(lobby.queueSize).toBe(0);
    expect(sender.forPlayer(1)).toContainEqual({ type: "queue_left" });

    // Player 2 queues then disconnects before anyone else joins.
    lobby.message(2, joinQueue);
    expect(lobby.queueSize).toBe(1);
    lobby.leave(2);
    expect(lobby.queueSize).toBe(0);

    // Player 3 joins alone and waits instead of matching with disconnected player 2.
    lobby.message(3, joinQueue);
    expect(lobby.queueSize).toBe(1);
    expect(lobby.roomCount).toBe(0);
  });

  it("runs two concurrent games without sharing board state or broadcasts", () => {
    const { sender, lobby } = setup({ random: () => 0 });

    for (const player of [1, 2, 3, 4]) {
      lobby.join(player);
      lobby.message(player, joinQueue);
    }
    expect(lobby.roomCount).toBe(2);
    sender.clear();

    // Player 1 plays e4 in game-1; player 3 plays d4 in game-2.
    lobby.message(1, inputMessage({ type: "move", from: "e2", to: "e4" }));
    lobby.message(3, inputMessage({ type: "move", from: "d2", to: "d4" }));
    lobby.publish();

    expect(sender.lastState(1)?.lastMove?.san).toBe("e4");
    expect(sender.lastState(2)?.lastMove?.san).toBe("e4");
    expect(sender.lastState(3)?.lastMove?.san).toBe("d4");
    expect(sender.lastState(4)?.lastMove?.san).toBe("d4");

    // Each player received only their own room's snapshot, not the other room's.
    expect(sender.forPlayer(1).filter((m) => m.type === "state")).toHaveLength(1);
    expect(sender.forPlayer(3).filter((m) => m.type === "state")).toHaveLength(1);
  });

  it("drives every active room with one shared ticker", () => {
    const { sender, lobby } = setup({
      gameOptions: { timeControl: { initialMs: 10_000, incrementMs: 0 } },
    });

    for (const player of [1, 2, 3, 4]) {
      lobby.join(player);
      lobby.message(player, joinQueue);
    }

    let now = 0;
    const tick = createTicker(lobby, new FixedStep(0.5, 5), () => now);
    now = 1.5;
    tick();

    expect(sender.lastState(1)?.clocks).toEqual({ whiteMs: 8_500, blackMs: 10_000 });
    expect(sender.lastState(3)?.clocks).toEqual({ whiteMs: 8_500, blackMs: 10_000 });
  });

  it("publishes the final state and removes the room when a game ends by resign", () => {
    const { sender, lobby } = setup();

    for (const player of [1, 2, 3, 4]) {
      lobby.join(player);
      lobby.message(player, joinQueue);
    }
    expect(lobby.roomCount).toBe(2);
    sender.clear();

    lobby.message(1, inputMessage({ type: "resign" }));

    expect(lobby.roomCount).toBe(1);
    expect(sender.lastState(1)?.status).toBe("finished");
    expect(sender.lastState(1)?.result).toBe("black");
    expect(sender.lastState(1)?.reason).toBe("resign");
    expect(sender.lastState(2)?.reason).toBe("resign");

    // Players from the finished game can immediately queue again.
    lobby.message(1, joinQueue);
    lobby.message(2, joinQueue);
    expect(lobby.roomCount).toBe(2);
    expect(sender.forPlayer(1)).toContainEqual({ type: "matched", gameId: "game-3", color: "w" });
  });

  it("publishes the final state and removes the room when a game ends by timeout", () => {
    const { sender, lobby } = setup({
      gameOptions: { timeControl: { initialMs: 1_000, incrementMs: 0 } },
    });

    lobby.join(1);
    lobby.join(2);
    lobby.message(1, joinQueue);
    lobby.message(2, joinQueue);
    sender.clear();

    lobby.step(1.5);
    lobby.publish();

    expect(lobby.roomCount).toBe(0);
    expect(sender.lastState(1)?.status).toBe("finished");
    expect(sender.lastState(1)?.result).toBe("black");
    expect(sender.lastState(1)?.reason).toBe("timeout");
    expect(sender.lastState(2)?.reason).toBe("timeout");
  });

  it("returns clear errors for invalid messages, duplicate joins, and out-of-game inputs", () => {
    const { sender, lobby } = setup();
    lobby.join(1);
    lobby.join(2);
    sender.clear();

    lobby.message(1, "not json");
    lobby.message(1, " ".repeat(5000));
    lobby.message(1, leaveQueue); // not in queue
    lobby.message(1, inputMessage({ type: "move", from: "e2", to: "e4" })); // not in a game

    lobby.message(1, joinQueue);
    lobby.message(1, joinQueue); // already in queue

    lobby.message(2, joinQueue); // matched!
    lobby.message(1, joinQueue); // already in a game

    const errors = sender
      .forPlayer(1)
      .filter((m) => m.type === "error")
      .map((m) => m.message);
    expect(errors).toEqual([
      "invalid message",
      "message too large",
      "not in queue",
      "not in a game",
      "already in queue",
      "already in a game",
    ]);
  });
});
