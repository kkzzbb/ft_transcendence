import { DEFAULT_POSITION } from "chess.js";
import { describe, expect, it } from "vitest";
import { boardSquares, isLightSquare, piecesFromFen, type Square } from "./board.ts";

describe("boardSquares", () => {
  it("returns 64 unique squares in White's display order", () => {
    const squares = boardSquares();
    expect(squares).toHaveLength(64);
    expect(new Set(squares).size).toBe(64);
    expect(squares.slice(0, 9)).toEqual(["a8", "b8", "c8", "d8", "e8", "f8", "g8", "h8", "a7"]);
    expect(squares.slice(-8)).toEqual(["a1", "b1", "c1", "d1", "e1", "f1", "g1", "h1"]);
  });

  it("starts at h1 and ends at a8 in Black's display order", () => {
    const squares = boardSquares("black");
    expect(squares).toHaveLength(64);
    expect(squares.slice(0, 9)).toEqual(["h1", "g1", "f1", "e1", "d1", "c1", "b1", "a1", "h2"]);
    expect(squares.slice(-8)).toEqual(["h8", "g8", "f8", "e8", "d8", "c8", "b8", "a8"]);
  });
});

describe("piecesFromFen", () => {
  it("indexes starting pieces by square and omits empty squares", () => {
    const pieces = piecesFromFen(DEFAULT_POSITION);

    expect(pieces?.size).toBe(32);
    expect(pieces?.get("e1")).toEqual({ type: "k", color: "w" });
    expect(pieces?.get("d8")).toEqual({ type: "q", color: "b" });
    expect(pieces?.has("e4")).toBe(false);
  });

  it("reads piece locations from a changed position", () => {
    const afterE4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
    const pieces = piecesFromFen(afterE4);

    expect(pieces?.get("e4")).toEqual({ type: "p", color: "w" });
    expect(pieces?.has("e2")).toBe(false);
  });

  it("returns undefined for malformed FEN", () => {
    expect(piecesFromFen("invalid FEN")).toBeUndefined();
  });
});

describe("isLightSquare", () => {
  it("places light squares at the top left and bottom right", () => {
    expect(isLightSquare("a8")).toBe(true);
    expect(isLightSquare("h1")).toBe(true);
    expect(isLightSquare("h8")).toBe(false);
    expect(isLightSquare("a1")).toBe(false);
  });

  it("alternates across a rank and down a file", () => {
    const rank: Square[] = ["a8", "b8", "c8", "d8", "e8", "f8", "g8", "h8"];
    const file: Square[] = ["a8", "a7", "a6", "a5", "a4", "a3", "a2", "a1"];
    const colors = [true, false, true, false, true, false, true, false];

    expect(rank.map(isLightSquare)).toEqual(colors);
    expect(file.map(isLightSquare)).toEqual(colors);
  });
});
