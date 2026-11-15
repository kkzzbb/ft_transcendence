import { z } from "zod";

// The WebSocket protocol between the browser and the C++ game server (apps/game).
// It must match apps/game/src/engine/room.hpp; change both in the same commit.

/** Browser -> game server. `data` depends on the game. */
export interface InputMessage<T> {
  type: "input";
  data: T;
}

export function inputMessage(data: unknown): string {
  const message: InputMessage<unknown> = { type: "input", data };
  return JSON.stringify(message);
}

/** Game server -> browser. `state` depends on the game and is checked with its own schema. */
export const serverMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("welcome"), player: z.number().int().positive() }),
  z.object({ type: z.literal("state"), tick: z.number().int().nonnegative(), state: z.unknown() }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);
export type ServerMessage = z.infer<typeof serverMessageSchema>;

/** Parses one raw WebSocket message; returns undefined for anything that doesn't match. */
export function parseServerMessage(raw: unknown): ServerMessage | undefined {
  if (typeof raw !== "string") return undefined;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return undefined;
  }
  const result = serverMessageSchema.safeParse(json);
  return result.success ? result.data : undefined;
}

// ---------------------------------------------------------------------------------------------
// Sandbox: the placeholder game (apps/game/src/games/sandbox.hpp).
// ---------------------------------------------------------------------------------------------

/** The direction to move in; each axis from -1 to 1. */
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
