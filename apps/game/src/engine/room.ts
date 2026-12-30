import {
  encodeServerMessage,
  maxClientMessageBytes,
  parseClientMessage,
  type ServerMessage,
} from "@transcendence/game-protocol";
import type { Game, PlayerId } from "./game.ts";

/** Where the room sends its messages. The WebSocket server implements it; tests use a fake. */
export interface Outbox {
  send(player: PlayerId, text: string): void;
  broadcast(text: string): void;
}

/** What the network layer tells the room about. */
export interface RoomEvents {
  join(player: PlayerId): void;
  leave(player: PlayerId): void;
  message(player: PlayerId, text: string): void;
}

/**
 * Runs one Game for a group of players and speaks the wire protocol defined in
 * `@transcendence/game-protocol`.
 */
export class Room implements RoomEvents {
  readonly #game: Game;
  readonly #outbox: Outbox;
  #tick = 0;

  constructor(game: Game, outbox: Outbox) {
    this.#game = game;
    this.#outbox = outbox;
  }

  get tick(): number {
    return this.#tick;
  }

  get isFinished(): boolean {
    return this.#game.isFinished?.() ?? false;
  }

  join(player: PlayerId): void {
    this.#game.onJoin(player);
    this.#send(player, { type: "welcome", player });
  }

  /** Seats a player in the game without sending `welcome` (used when Lobby already welcomed them). */
  addPlayer(player: PlayerId): void {
    this.#game.onJoin(player);
  }

  leave(player: PlayerId): void {
    this.#game.onLeave(player);
  }

  message(player: PlayerId, text: string): void {
    if (Buffer.byteLength(text, "utf8") > maxClientMessageBytes) {
      this.#sendError(player, "message too large");
      return;
    }
    const message = parseClientMessage(text);
    if (message?.type !== "input") {
      this.#sendError(player, 'expected {"type":"input","data":...}');
      return;
    }
    this.handleInput(player, message.data);
  }

  handleInput(player: PlayerId, data: unknown): void {
    if (!this.#game.onInput(player, data)) {
      this.#sendError(player, "invalid input");
    }
  }

  step(dt: number): void {
    this.#game.update(dt);
    this.#tick++;
  }

  publish(): void {
    const message: ServerMessage = {
      type: "state",
      tick: this.#tick,
      state: this.#game.snapshot(),
    };
    this.#outbox.broadcast(encodeServerMessage(message));
  }

  #send(player: PlayerId, message: ServerMessage): void {
    this.#outbox.send(player, encodeServerMessage(message));
  }

  #sendError(player: PlayerId, message: string): void {
    this.#send(player, { type: "error", message });
  }
}
