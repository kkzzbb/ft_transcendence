import { describe, expect, it } from "vitest";
import {
  chessInputSchema,
  chessStateSchema,
  encodeServerMessage,
  inputMessage,
  parseClientMessage,
  parseServerMessage,
} from "./index.ts";

describe("parseServerMessage", () => {
  it("parses each message the server sends", () => {
    expect(parseServerMessage('{"type":"welcome","player":1}')).toEqual({
      type: "welcome",
      player: 1,
    });
    expect(parseServerMessage('{"type":"state","tick":3,"state":{"a":1}}')).toEqual({
      type: "state",
      tick: 3,
      state: { a: 1 },
    });
    expect(parseServerMessage('{"type":"error","message":"no"}')).toEqual({
      type: "error",
      message: "no",
    });
  });

  it("returns undefined for anything else", () => {
    expect(parseServerMessage("not json")).toBeUndefined();
    expect(parseServerMessage('{"type":"dance"}')).toBeUndefined();
    expect(parseServerMessage('{"type":"welcome","player":0}')).toBeUndefined();
    expect(parseServerMessage(new ArrayBuffer(1))).toBeUndefined();
  });
});

describe("inputMessage", () => {
  it("wraps the data the way the server expects", () => {
    expect(JSON.parse(inputMessage({ x: 1, y: 0 }))).toEqual({
      type: "input",
      data: { x: 1, y: 0 },
    });
  });
});

describe("parseClientMessage", () => {
  it("parses an input message", () => {
    expect(parseClientMessage(inputMessage({ x: 1 }))).toEqual({ type: "input", data: { x: 1 } });
  });

  it("returns undefined for anything else", () => {
    for (const raw of ["not json", "[1,2]", '{"type":3}', '{"type":"dance"}', 42]) {
      expect(parseClientMessage(raw)).toBeUndefined();
    }
  });
});

describe("encodeServerMessage", () => {
  it("round-trips through parseServerMessage", () => {
    const message = { type: "state", tick: 2, state: { a: 1 } } as const;
    expect(parseServerMessage(encodeServerMessage(message))).toEqual(message);
  });
});

describe("chessInputSchema", () => {
  it("accepts a move with or without promotion", () => {
    expect(chessInputSchema.parse({ type: "move", from: "e2", to: "e4" })).toEqual({
      type: "move",
      from: "e2",
      to: "e4",
    });
    expect(
      chessInputSchema.parse({ type: "move", from: "e7", to: "e8", promotion: "q" }),
    ).toEqual({
      type: "move",
      from: "e7",
      to: "e8",
      promotion: "q",
    });
  });

  it("rejects invalid squares, promotions and unknown actions", () => {
    expect(chessInputSchema.safeParse({ type: "move", from: "e9", to: "e4" }).success).toBe(false);
    expect(chessInputSchema.safeParse({ type: "move", from: "E2", to: "e4" }).success).toBe(false);
    expect(
      chessInputSchema.safeParse({ type: "move", from: "e7", to: "e8", promotion: "k" }).success,
    ).toBe(false);
    expect(chessInputSchema.safeParse({ type: "teleport", from: "e2", to: "e4" }).success).toBe(
      false,
    );
  });
});

describe("chessStateSchema", () => {
  it("accepts what ChessGame sends", () => {
    const state = {
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      turn: "w" as const,
      players: { white: 1, black: null },
      lastMove: null,
      inCheck: false,
      status: "waiting" as const,
    };
    expect(chessStateSchema.parse(state)).toEqual(state);
  });

  it("rejects invalid seats or turn values", () => {
    expect(
      chessStateSchema.safeParse({
        fen: "8/8/8/8/8/8/8/8 w - - 0 1",
        turn: "white",
        players: { white: 0, black: null },
        lastMove: null,
        inCheck: false,
        status: "waiting",
      }).success,
    ).toBe(false);
  });
});
