import {
  encodeServerMessage,
  maxClientMessageBytes,
  parseClientMessage,
  type ServerMessage,
} from "@transcendence/game-protocol";
import type { Game, PlayerId } from "./game.ts";
import { Room, type Outbox, type RoomEvents } from "./room.ts";
import type { Tickable } from "./ticker.ts";

/** Direct delivery to one player (WsServer in production; a fake in unit tests). */
export interface Sender {
  send(player: PlayerId, text: string): void;
}

interface ActiveRoom {
  room: Room;
  /** Both players assigned to this match, used to clean up `#playerRoom` when the game ends. */
  players: [PlayerId, PlayerId];
  /** Connected members receiving this room's broadcasts (ready for spectators later). */
  members: Set<PlayerId>;
}

export interface LobbyOptions {
  /** Creates a fresh Game instance for each newly matched room. */
  createGame: () => Game;
  /** Sends raw JSON text to a single connected player. */
  sender: Sender;
  /** Returns a number in [0, 1) to pick white vs black; tests pass a fixed value. */
  random?: () => number;
}

/**
 * Coordinates the 1v1 matchmaking queue and all active game rooms.
 *
 * Implements `RoomEvents` so `WsServer` forwards socket events straight to it, and `Tickable` so
 * one single ticker steps and publishes every active room in one pass.
 */
export class Lobby implements RoomEvents, Tickable {
  readonly #createGame: () => Game;
  readonly #sender: Sender;
  readonly #random: () => number;
  readonly #queue: PlayerId[] = [];
  readonly #rooms = new Map<string, ActiveRoom>();
  readonly #playerRoom = new Map<PlayerId, string>();
  #nextGameId = 1;

  constructor(options: LobbyOptions) {
    this.#createGame = options.createGame;
    this.#sender = options.sender;
    this.#random = options.random ?? Math.random;
  }

  get roomCount(): number {
    return this.#rooms.size;
  }

  get queueSize(): number {
    return this.#queue.length;
  }

  join(player: PlayerId): void {
    this.#send(player, { type: "welcome", player });
  }

  leave(player: PlayerId): void {
    const queueIndex = this.#queue.indexOf(player);
    if (queueIndex !== -1) {
      this.#queue.splice(queueIndex, 1);
    }

    const gameId = this.#playerRoom.get(player);
    if (gameId !== undefined) {
      const active = this.#rooms.get(gameId);
      if (active) {
        // Stop broadcasting to the closed socket, but keep the match running so the clock ticks.
        active.members.delete(player);
      }
      this.#playerRoom.delete(player);
    }
  }

  message(player: PlayerId, text: string): void {
    if (Buffer.byteLength(text, "utf8") > maxClientMessageBytes) {
      this.#sendError(player, "message too large");
      return;
    }

    const parsed = parseClientMessage(text);
    if (!parsed) {
      this.#sendError(player, "invalid message");
      return;
    }

    if (parsed.type === "queue_join") {
      this.#joinQueue(player);
    } else if (parsed.type === "queue_leave") {
      this.#leaveQueue(player);
    } else {
      this.#forwardInput(player, parsed.data);
    }
  }

  step(dt: number): void {
    for (const active of this.#rooms.values()) {
      if (!active.room.isFinished) {
        active.room.step(dt);
      }
    }
  }

  publish(): void {
    // Copy keys first because finished rooms are removed right after their final snapshot.
    for (const [gameId, active] of [...this.#rooms]) {
      active.room.publish();
      if (active.room.isFinished) {
        this.#removeRoom(gameId);
      }
    }
  }

  #joinQueue(player: PlayerId): void {
    if (this.#playerRoom.has(player)) {
      this.#sendError(player, "already in a game");
      return;
    }
    if (this.#queue.includes(player)) {
      this.#sendError(player, "already in queue");
      return;
    }

    this.#queue.push(player);
    this.#send(player, { type: "queue_joined" });

    if (this.#queue.length >= 2) {
      this.#matchNextPair();
    }
  }

  #leaveQueue(player: PlayerId): void {
    const index = this.#queue.indexOf(player);
    if (index === -1) {
      this.#sendError(player, "not in queue");
      return;
    }

    this.#queue.splice(index, 1);
    this.#send(player, { type: "queue_left" });
  }

  #matchNextPair(): void {
    const first = this.#queue.shift();
    const second = this.#queue.shift();
    if (first === undefined || second === undefined) return;

    const firstIsWhite = this.#random() < 0.5;
    const white = firstIsWhite ? first : second;
    const black = firstIsWhite ? second : first;

    const gameId = `game-${String(this.#nextGameId++)}`;
    const members = new Set<PlayerId>([white, black]);
    const outbox: Outbox = {
      send: (target, text) => {
        this.#sender.send(target, text);
      },
      broadcast: (text) => {
        for (const member of members) {
          this.#sender.send(member, text);
        }
      },
    };

    const room = new Room(this.#createGame(), outbox);
    room.addPlayer(white);
    room.addPlayer(black);

    this.#rooms.set(gameId, { room, players: [white, black], members });
    this.#playerRoom.set(white, gameId);
    this.#playerRoom.set(black, gameId);

    this.#send(white, { type: "matched", gameId, color: "w" });
    this.#send(black, { type: "matched", gameId, color: "b" });
    room.publish();
  }

  #forwardInput(player: PlayerId, data: unknown): void {
    const gameId = this.#playerRoom.get(player);
    if (gameId === undefined) {
      this.#sendError(player, "not in a game");
      return;
    }

    const active = this.#rooms.get(gameId);
    if (!active) {
      this.#sendError(player, "not in a game");
      return;
    }

    active.room.handleInput(player, data);
    if (active.room.isFinished) {
      active.room.publish();
      this.#removeRoom(gameId);
    }
  }

  #removeRoom(gameId: string): void {
    const active = this.#rooms.get(gameId);
    if (!active) return;

    this.#rooms.delete(gameId);
    for (const player of active.players) {
      if (this.#playerRoom.get(player) === gameId) {
        this.#playerRoom.delete(player);
      }
    }
  }

  #send(player: PlayerId, message: ServerMessage): void {
    this.#sender.send(player, encodeServerMessage(message));
  }

  #sendError(player: PlayerId, message: string): void {
    this.#send(player, { type: "error", message });
  }
}
