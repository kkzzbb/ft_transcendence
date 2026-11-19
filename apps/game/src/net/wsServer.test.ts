import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import type { RoomEvents } from "../engine/room.ts";
import { WsServer } from "./wsServer.ts";

let server: WsServer | undefined;
afterEach(async () => {
  await server?.close();
});

/** Resolves when `check` returns true, polling every few milliseconds. */
async function until(check: () => boolean): Promise<void> {
  for (let i = 0; i < 200 && !check(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  expect(check()).toBe(true);
}

describe("WsServer", () => {
  it("reports joins, text messages and leaves, and delivers sends", async () => {
    const log: string[] = [];
    const events: RoomEvents = {
      join: (player) => log.push(`join ${String(player)}`),
      leave: (player) => log.push(`leave ${String(player)}`),
      message: (player, text) => log.push(`message ${String(player)} ${text}`),
    };
    server = new WsServer();
    const port = await server.listen(0, events);

    const client = new WebSocket(`ws://127.0.0.1:${String(port)}`);
    const received: string[] = [];
    client.on("message", (data: Buffer) => received.push(data.toString()));
    await new Promise((resolve) => client.once("open", resolve));
    await until(() => log.includes("join 1"));

    client.send("hello");
    client.send(Buffer.from([1, 2, 3]), { binary: true }); // ignored
    await until(() => log.includes("message 1 hello"));

    server.send(1, "to you");
    server.broadcast("to all");
    await until(() => received.length === 2);
    expect(received).toEqual(["to you", "to all"]);

    client.close();
    await until(() => log.includes("leave 1"));
    expect(log).toEqual(["join 1", "message 1 hello", "leave 1"]);
  });
});
