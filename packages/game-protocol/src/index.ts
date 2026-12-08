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
// Chess: player actions and authoritative game state (apps/game/src/games/chess.ts).
// ---------------------------------------------------------------------------------------------

/** One square on the board in algebraic coordinates, from "a1" to "h8". */
export const chessSquareSchema = z.string().regex(/^[a-h][1-8]$/);
export type ChessSquare = z.infer<typeof chessSquareSchema>;

/** Piece a pawn can promote to when reaching the last rank. */
export const chessPromotionSchema = z.enum(["q", "r", "b", "n"]);
export type ChessPromotion = z.infer<typeof chessPromotionSchema>;

/** Side to move or player colour, matching chess.js ("w" = white, "b" = black). */
export const chessColorSchema = z.enum(["w", "b"]);
export type ChessColor = z.infer<typeof chessColorSchema>;

/** A player action sent inside `{"type":"input","data":...}`. */
export const chessInputSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("move"),
    from: chessSquareSchema,
    to: chessSquareSchema,
    promotion: chessPromotionSchema.optional(),
  }),
]);
export type ChessInput = z.infer<typeof chessInputSchema>;

/** The last move played, used by the browser to highlight squares and show notation. */
export const chessLastMoveSchema = z.object({
  from: chessSquareSchema,
  to: chessSquareSchema,
  san: z.string().min(1),
});
export type ChessLastMove = z.infer<typeof chessLastMoveSchema>;

const playerSeatSchema = z.number().int().positive().nullable();

/** Authoritative chess snapshot broadcast inside `{"type":"state","tick":...,"state":...}`. */
export const chessStateSchema = z.object({
  fen: z.string().min(1),
  turn: chessColorSchema,
  players: z.object({
    white: playerSeatSchema,
    black: playerSeatSchema,
  }),
  lastMove: chessLastMoveSchema.nullable(),
  inCheck: z.boolean(),
  status: z.enum(["waiting", "playing", "finished"]),
});
export type ChessState = z.infer<typeof chessStateSchema>;
