import { describe, expect, it } from "vitest";
import { chessStateSchema } from "@transcendence/game-protocol";
import { ChessGame, defaultTimeControl, type ChessGameOptions } from "./chess.ts";

function seatedGame(options?: ChessGameOptions): ChessGame {
  const game = new ChessGame(options);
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
    expect(afterWhite.result).toBeNull();
    expect(afterWhite.reason).toBeNull();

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

  it("rejects illegal chess moves without changing the board or clocks", () => {
    const game = seatedGame({ timeControl: { initialMs: 10_000, incrementMs: 2_000 } });
    const before = game.snapshot();

    expect(game.onInput(1, { type: "move", from: "e2", to: "e5" })).toBe(false); // 3 squares
    expect(game.onInput(1, { type: "move", from: "e7", to: "e5" })).toBe(false); // opponent piece
    expect(game.onInput(1, { type: "move", from: "e4", to: "e5" })).toBe(false); // empty square
    expect(game.snapshot()).toEqual(before);
  });

  it("handles pawn promotion and rejects promotion moves with no piece chosen", () => {
    const promotionFen = "7k/4P3/8/8/8/8/8/4K3 w - - 0 1";
    const game = seatedGame({ fen: promotionFen });

    expect(game.onInput(1, { type: "move", from: "e7", to: "e8" })).toBe(false);
    expect(game.onInput(1, { type: "move", from: "e7", to: "e8", promotion: "n" })).toBe(true);
    expect(game.snapshot().lastMove).toEqual({ from: "e7", to: "e8", san: "e8=N" });
    expect(game.snapshot().fen).toContain("4N2k");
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
      { type: "flip_table" },
    ];
    for (const input of badInputs) {
      expect(game.onInput(1, input)).toBe(false);
    }
  });

  describe("clocks and increments", () => {
    it("defaults to 15+0 and only counts down while playing", () => {
      const game = new ChessGame();
      game.onJoin(1);
      game.update(10); // waiting for black: clocks must not move
      expect(game.snapshot().clocks).toEqual({
        whiteMs: defaultTimeControl.initialMs,
        blackMs: defaultTimeControl.initialMs,
      });

      game.onJoin(2);
      game.update(1.5);
      expect(game.snapshot().clocks).toEqual({
        whiteMs: defaultTimeControl.initialMs - 1_500,
        blackMs: defaultTimeControl.initialMs,
      });
    });

    it("adds the increment to the moving player and switches the running clock", () => {
      const game = seatedGame({ timeControl: { initialMs: 60_000, incrementMs: 2_000 } });

      game.update(5); // white uses 5s -> 55s left
      expect(game.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(true);
      // white gets +2s increment -> 57s
      expect(game.snapshot().clocks).toEqual({ whiteMs: 57_000, blackMs: 60_000 });

      game.update(3); // black uses 3s -> 57s left
      expect(game.onInput(2, { type: "move", from: "e7", to: "e5" })).toBe(true);
      // black gets +2s increment -> 59s
      expect(game.snapshot().clocks).toEqual({ whiteMs: 57_000, blackMs: 59_000 });
    });

    it("ends on timeout for white and for black, even across fractional fixed steps", () => {
      const whiteFlags = seatedGame({ timeControl: { initialMs: 1_000, incrementMs: 0 } });
      for (let i = 0; i < 30; i++) {
        whiteFlags.update(1 / 30);
      }
      const afterWhiteTimeout = chessStateSchema.parse(whiteFlags.snapshot());
      expect(afterWhiteTimeout.status).toBe("finished");
      expect(afterWhiteTimeout.result).toBe("black");
      expect(afterWhiteTimeout.reason).toBe("timeout");
      expect(afterWhiteTimeout.clocks).toEqual({ whiteMs: 0, blackMs: 1_000 });

      // Clock stops ticking once finished and moves are rejected
      whiteFlags.update(10);
      expect(whiteFlags.snapshot().clocks).toEqual({ whiteMs: 0, blackMs: 1_000 });
      expect(whiteFlags.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(false);

      const blackFlags = seatedGame({ timeControl: { initialMs: 2_000, incrementMs: 0 } });
      expect(blackFlags.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(true);
      blackFlags.update(5);
      expect(blackFlags.snapshot().status).toBe("finished");
      expect(blackFlags.snapshot().result).toBe("white");
      expect(blackFlags.snapshot().reason).toBe("timeout");
      expect(blackFlags.snapshot().clocks.blackMs).toBe(0);
    });
  });

  describe("board endings", () => {
    it("ends in checkmate and rejects moves afterward", () => {
      const game = seatedGame();
      expect(game.onInput(1, { type: "move", from: "f2", to: "f3" })).toBe(true);
      expect(game.onInput(2, { type: "move", from: "e7", to: "e5" })).toBe(true);
      expect(game.onInput(1, { type: "move", from: "g2", to: "g4" })).toBe(true);
      expect(game.onInput(2, { type: "move", from: "d8", to: "h4" })).toBe(true);

      const state = chessStateSchema.parse(game.snapshot());
      expect(state.inCheck).toBe(true);
      expect(state.status).toBe("finished");
      expect(state.result).toBe("black");
      expect(state.reason).toBe("checkmate");
      expect(state.lastMove?.san).toBe("Qh4#");
      expect(game.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(false);
    });

    it("ends in stalemate", () => {
      const game = seatedGame({ fen: "7k/8/5QK1/8/8/8/8/8 w - - 0 1" });
      expect(game.onInput(1, { type: "move", from: "f6", to: "f7" })).toBe(true);

      const state = chessStateSchema.parse(game.snapshot());
      expect(state.status).toBe("finished");
      expect(state.result).toBe("draw");
      expect(state.reason).toBe("stalemate");
      expect(state.inCheck).toBe(false);
    });

    it("ends in a draw by insufficient material", () => {
      // K vs K+R is still playable; once White captures the rook, only two kings remain.
      const game = seatedGame({ fen: "k7/8/4r3/4K3/8/8/8/8 w - - 0 1" });
      expect(game.onInput(1, { type: "move", from: "e5", to: "e6" })).toBe(true);

      const state = chessStateSchema.parse(game.snapshot());
      expect(state.status).toBe("finished");
      expect(state.result).toBe("draw");
      expect(state.reason).toBe("insufficient_material");
    });

    it("ends in a draw by threefold repetition", () => {
      const game = seatedGame();
      const sequence: [number, string, string][] = [
        [1, "g1", "f3"],
        [2, "g8", "f6"],
        [1, "f3", "g1"],
        [2, "f6", "g8"], // 2nd time in starting position
        [1, "g1", "f3"],
        [2, "g8", "f6"],
        [1, "f3", "g1"],
        [2, "f6", "g8"], // 3rd time in starting position
      ];
      for (const [player, from, to] of sequence) {
        expect(game.onInput(player, { type: "move", from, to })).toBe(true);
      }

      const state = chessStateSchema.parse(game.snapshot());
      expect(state.status).toBe("finished");
      expect(state.result).toBe("draw");
      expect(state.reason).toBe("threefold_repetition");
    });

    it("ends in a draw by the fifty-move rule", () => {
      const game = seatedGame({ fen: "4k3/8/8/8/8/8/8/R3K3 w - - 99 50" });
      expect(game.onInput(1, { type: "move", from: "a1", to: "a2" })).toBe(true);

      const state = chessStateSchema.parse(game.snapshot());
      expect(state.status).toBe("finished");
      expect(state.result).toBe("draw");
      expect(state.reason).toBe("fifty_move_rule");
    });
  });

  describe("resign and draw offers", () => {
    it("lets either seated player resign, even on the opponent's turn", () => {
      const game = seatedGame();
      game.onJoin(3);
      expect(game.onInput(3, { type: "resign" })).toBe(false); // spectator cannot resign

      // It is white's turn, but black can still resign.
      expect(game.onInput(2, { type: "resign" })).toBe(true);
      const state = chessStateSchema.parse(game.snapshot());
      expect(state.status).toBe("finished");
      expect(state.result).toBe("white");
      expect(state.reason).toBe("resign");
      expect(game.onInput(1, { type: "resign" })).toBe(false); // already finished
    });

    it("supports offering and accepting a draw, and blocks self-accept", () => {
      const game = seatedGame();
      expect(game.onInput(1, { type: "draw_accept" })).toBe(false); // no offer yet

      expect(game.onInput(1, { type: "draw_offer" })).toBe(true);
      expect(game.snapshot().drawOffer).toBe("w");
      expect(game.onInput(1, { type: "draw_offer" })).toBe(false); // already pending
      expect(game.onInput(1, { type: "draw_accept" })).toBe(false); // cannot accept own offer

      expect(game.onInput(2, { type: "draw_accept" })).toBe(true);
      const state = chessStateSchema.parse(game.snapshot());
      expect(state.status).toBe("finished");
      expect(state.result).toBe("draw");
      expect(state.reason).toBe("draw_agreement");
      expect(state.drawOffer).toBeNull();
    });

    it("lets the opponent decline a draw offer and clears it", () => {
      const game = seatedGame();
      expect(game.onInput(1, { type: "draw_offer" })).toBe(true);
      expect(game.onInput(1, { type: "draw_decline" })).toBe(false); // cannot decline own offer

      expect(game.onInput(2, { type: "draw_decline" })).toBe(true);
      expect(game.snapshot().drawOffer).toBeNull();
      expect(game.snapshot().status).toBe("playing");
    });

    it("expires a draw offer when the offerer's opponent moves", () => {
      const game = seatedGame();

      // White offers a draw on white's own turn, then moves: offer stays open for black.
      expect(game.onInput(1, { type: "draw_offer" })).toBe(true);
      expect(game.onInput(1, { type: "move", from: "e2", to: "e4" })).toBe(true);
      expect(game.snapshot().drawOffer).toBe("w");

      // Black replies with a move instead of accepting: white's offer expires.
      expect(game.onInput(2, { type: "move", from: "e7", to: "e5" })).toBe(true);
      expect(game.snapshot().drawOffer).toBeNull();
      expect(game.onInput(2, { type: "draw_accept" })).toBe(false);
    });
  });
});
