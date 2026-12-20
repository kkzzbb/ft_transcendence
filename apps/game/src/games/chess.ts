import { Chess } from "chess.js";
import {
  chessInputSchema,
  type ChessLastMove,
  type ChessState,
} from "@transcendence/game-protocol";
import type { Game, PlayerId } from "../engine/game.ts";

/**
 * Authoritative chess game. The server owns the board (via `chess.js`), assigns white and black
 * seats as players join, and validates every move against both the wire schema and chess rules.
 *
 * Input and state are `ChessInput` and `ChessState` from `@transcendence/game-protocol`.
 */
export class ChessGame implements Game {
  readonly #chess: Chess;
  #white: PlayerId | null = null;
  #black: PlayerId | null = null;
  #lastMove: ChessLastMove | null = null;

  /** Pass a custom FEN in tests to start from a specific board position. */
  constructor(fen?: string) {
    this.#chess = new Chess(fen);
  }

  onJoin(player: PlayerId): void {
    if (player === this.#white || player === this.#black) return;
    if (this.#white === null) {
      this.#white = player;
    } else if (this.#black === null) {
      this.#black = player;
    }
  }

  onLeave(player: PlayerId): void {
    if (this.#white === player) this.#white = null;
    if (this.#black === player) this.#black = null;
  }

  onInput(player: PlayerId, input: unknown): boolean {
    if (this.#status() !== "playing") return false;

    const activePlayer = this.#chess.turn() === "w" ? this.#white : this.#black;
    if (player !== activePlayer) return false;

    const parsed = chessInputSchema.safeParse(input);
    if (!parsed.success) return false;

    const { from, to, promotion } = parsed.data;
    try {
      const move = this.#chess.move(promotion ? { from, to, promotion } : { from, to });
      this.#lastMove = { from: move.from, to: move.to, san: move.san };
      return true;
    } catch {
      return false;
    }
  }

  update(): void {
    // Clocks will count down here in #28; for now chess only changes on player moves.
  }

  snapshot(): ChessState {
    return {
      fen: this.#chess.fen(),
      turn: this.#chess.turn(),
      players: {
        white: this.#white,
        black: this.#black,
      },
      lastMove: this.#lastMove,
      inCheck: this.#chess.inCheck(),
      status: this.#status(),
    };
  }

  #status(): ChessState["status"] {
    if (this.#chess.isGameOver()) return "finished";
    if (this.#white === null || this.#black === null) return "waiting";
    return "playing";
  }
}
