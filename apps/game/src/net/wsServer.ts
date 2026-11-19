import type { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import type { PlayerId } from "../engine/game.ts";
import type { Outbox, RoomEvents } from "../engine/room.ts";

/**
 * Accepts WebSocket connections, gives each one a player id and reports joins, leaves and text
 * messages to the room. It is also the room's `Outbox`.
 */
export class WsServer implements Outbox {
  readonly #sockets = new Map<PlayerId, WebSocket>();
  #nextPlayer: PlayerId = 1;
  #server: WebSocketServer | undefined;

  /** Starts listening (port 0 picks a free one); resolves with the port once it is bound. */
  listen(port: number, events: RoomEvents): Promise<number> {
    return new Promise((resolve, reject) => {
      // The room rejects messages over 4 KB with an error; anything far bigger closes the socket.
      const server = new WebSocketServer({ port, maxPayload: 64 * 1024 });
      this.#server = server;
      server.once("error", reject);
      server.once("listening", () => {
        resolve((server.address() as AddressInfo).port);
      });
      server.on("connection", (socket) => {
        this.#accept(socket, events);
      });
    });
  }

  /** Closes every connection and stops listening. */
  close(): Promise<void> {
    return new Promise((resolve) => {
      for (const socket of this.#sockets.values()) socket.close(1001, "server stopping");
      if (!this.#server) {
        resolve();
        return;
      }
      this.#server.close(() => {
        resolve();
      });
    });
  }

  send(player: PlayerId, text: string): void {
    const socket = this.#sockets.get(player);
    if (socket?.readyState === WebSocket.OPEN) socket.send(text);
  }

  broadcast(text: string): void {
    for (const socket of this.#sockets.values()) {
      if (socket.readyState === WebSocket.OPEN) socket.send(text);
    }
  }

  #accept(socket: WebSocket, events: RoomEvents): void {
    const player = this.#nextPlayer++;
    this.#sockets.set(player, socket);
    socket.on("message", (data, isBinary) => {
      if (isBinary || !Buffer.isBuffer(data)) return; // the protocol is JSON text only
      events.message(player, data.toString("utf8"));
    });
    socket.on("close", () => {
      this.#sockets.delete(player);
      events.leave(player);
    });
    socket.on("error", (error) => {
      console.warn(`player ${String(player)}: ${error.message}`);
    });
    events.join(player);
  }
}
