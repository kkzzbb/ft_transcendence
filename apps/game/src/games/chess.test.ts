import { describe, expect, it } from "vitest";
import { chessStateSchema } from "@transcendence/game-protocol";
import { ChessGame } from "./chess.ts";

function seatedGame(fen?: string): ChessGame {
  const game = new ChessGame(fen);
  game.onJoin(1);
  game.onJoin(2);
  return game;
}

describe("ChessGame", () => {
  it("assigns white then black, ignores extra players, and frees seats on leave", () => {
    const game = new ChessGame();
    expect(game.snapshot().status).toBe("waiting");
    expect(game.snapshot().players).toEqual({ white: null, black: null });

    game.onJoin(1);
    game.onJoin(1); // joining twice does not also take black
    expect(game.snapshot().players).toEqual({ white: 1, black: null });
    expect(game.snapshot().status).toBe("waiting");

    game.onJoin(2);
    game.onJoin(3); // third connection cannot overwrite a seated player
    expect(game.snapshot().players).toEqual({ white: 1, black: 2 });
    expect(game.snapshot().status).toBe("playing");

    game.onLeave(1);
    expect(game.snapshot().players).toEqual({ white: null, black: 2 });
    expect(game.snapshot().status).toBe("waiting");

    game.onJoin(4);
    expect(game.snapshot().players).toEqual({ white: 4, black: 2 });
    expect(game.snapshot().status).toBe("playing");
  });

  it("applies legal moves, updates the snapshot, and matches chessStateSchema", () => {
    const game = seatedGame();

    expect(game.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(true);
    const afterWhite = chessStateSchema.parse(game.snapshot());
    expect(afterWhite.turn).toBe("b");
    expect(afterWhite.lastMove).toEqual({ from: "e2", to: "e4", san: "e4" });
    expect(afterWhite.inCheck).toBe(false);
    expect(afterWhite.status).toBe("playing");

    expect(game.onInput(2, { type: "move", from: "e7", to: "e5" })).toBe(true);
    const afterBlack = chessStateSchema.parse(game.snapshot());
    expect(afterBlack.turn).toBe("w");
    expect(afterBlack.lastMove).toEqual({ from: "e7", to: "e5", san: "e5" });
  });

  it("rejects moves before both players join, out of turn, or from spectators", () => {
    const game = new ChessGame();
    game.onJoin(1);
    expect(game.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(false);

    game.onJoin(2);
    game.onJoin(3);
    expect(game.onInput(2, { type: "move", from: "e7", to: "e5" })).toBe(false); // white's turn
    expect(game.onInput(3, { type: "move", from: "e2", to: "e4" })).toBe(false); // spectator
    expect(game.onInput(99, { type: "move", from: "e2", to: "e4" })).toBe(false); // unknown player

    expect(game.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(true);
    expect(game.onInput(1, { type: "move", from: "d2", to: "d4" })).toBe(false); // black's turn
  });

  it("rejects illegal chess moves without changing the board", () => {
    const game = seatedGame();
    const before = game.snapshot();

    expect(game.onInput(1, { type: "move", from: "e2", to: "e5" })).toBe(false); // 3 squares
    expect(game.onInput(1, { type: "move", from: "e7", to: "e5" })).toBe(false); // opponent piece
    expect(game.onInput(1, { type: "move", from: "e4", to: "e5" })).toBe(false); // empty square
    expect(game.snapshot()).toEqual(before);
  });

  it("handles pawn promotion and rejects promotion moves with no piece chosen", () => {
    const promotionFen = "7k/4P3/8/8/8/8/8/4K3 w - - 0 1";
    const game = seatedGame(promotionFen);

    expect(game.onInput(1, { type: "move", from: "e7", to: "e8" })).toBe(false);
    expect(game.onInput(1, { type: "move", from: "e7", to: "e8", promotion: "n" })).toBe(true);
    expect(game.snapshot().lastMove).toEqual({ from: "e7", to: "e8", san: "e8=N" });
    expect(game.snapshot().fen).toContain("4N2k");
  });

  it("detects check, checkmate, and rejects moves after the game finishes", () => {
    const game = seatedGame();
    expect(game.onInput(1, { type: "move", from: "f2", to: "f3" })).toBe(true);
    expect(game.onInput(2, { type: "move", from: "e7", to: "e5" })).toBe(true);
    expect(game.onInput(1, { type: "move", from: "g2", to: "g4" })).toBe(true);
    expect(game.onInput(2, { type: "move", from: "d8", to: "h4" })).toBe(true);

    const state = game.snapshot();
    expect(state.inCheck).toBe(true);
    expect(state.status).toBe("finished");
    expect(state.lastMove?.san).toBe("Qh4#");

    expect(game.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(false);
  });

  it("rejects malformed input without throwing", () => {
    const game = seatedGame();
    const badInputs: unknown[] = [
      null,
      undefined,
      "e2e4",
      [],
      {},
      { type: "move", from: "e2" },
      { type: "move", from: "e9", to: "e4" },
      { type: "move", from: "E2", to: "e4" },
      { type: "move", from: "e7", to: "e8", promotion: "k" },
      { type: "resign" },
    ];
    for (const input of badInputs) {
      expect(game.onInput(1, input)).toBe(false);
    }
  });
});
