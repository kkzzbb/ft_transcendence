import { z } from "zod";

// The WebSocket protocol between the browser (apps/web) and the game server (apps/game).
// Both sides import this package, so a change here is checked on both sides at once.
//
//   client -> server  {"type":"input","data":{...}}
//   server -> client  {"type":"welcome","player":<id>}
//                     {"type":"state","tick":<n>,"state":{...}}
//                     {"type":"error","message":"..."}

/** The largest client message the game server accepts, in bytes. */
export const maxClientMessageBytes = 4096;

/** Browser -> game server. `data` depends on the game, which validates it itself. */
export const clientMessageSchema = z.object({ type: z.literal("input"), data: z.unknown() });
export type ClientMessage = z.infer<typeof clientMessageSchema>;

export function inputMessage(data: unknown): string {
  const message: ClientMessage = { type: "input", data };
  return JSON.stringify(message);
}

/** Game server -> browser. `state` depends on the game and is checked with its own schema. */
export const serverMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("welcome"), player: z.number().int().positive() }),
  z.object({ type: z.literal("state"), tick: z.number().int().nonnegative(), state: z.unknown() }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);
export type ServerMessage = z.infer<typeof serverMessageSchema>;

export function encodeServerMessage(message: ServerMessage): string {
  return JSON.stringify(message);
}

/** Parses JSON text with `schema`; returns undefined for anything that doesn't match. */
function parseJson<T>(schema: z.ZodType<T>, raw: unknown): T | undefined {
  if (typeof raw !== "string") return undefined;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return undefined;
  }
  const result = schema.safeParse(json);
  return result.success ? result.data : undefined;
}

/** Parses one raw WebSocket message from the server (used by the browser). */
export function parseServerMessage(raw: unknown): ServerMessage | undefined {
  return parseJson(serverMessageSchema, raw);
}

/** Parses one raw WebSocket message from a client (used by the game server). */
export function parseClientMessage(raw: unknown): ClientMessage | undefined {
  return parseJson(clientMessageSchema, raw);
}

// ---------------------------------------------------------------------------------------------
// Sandbox: the placeholder game until chess (apps/game/src/games/sandbox.ts).
// ---------------------------------------------------------------------------------------------

/** The direction to move in; each axis from -1 to 1 (finite numbers only). */
export const sandboxInputSchema = z.object({
  x: z.number().min(-1).max(1),
  y: z.number().min(-1).max(1),
});
export type SandboxInput = z.infer<typeof sandboxInputSchema>;

export const sandboxStateSchema = z.object({
  width: z.number().positive(),
  height: z.number().positive(),
  players: z.array(z.object({ id: z.number().int().positive(), x: z.number(), y: z.number() })),
});
export type SandboxState = z.infer<typeof sandboxStateSchema>;
