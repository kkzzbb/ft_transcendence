import { Chess } from "chess.js";
import {
  chessInputSchema,
  type ChessColor,
  type ChessEndReason,
  type ChessInput,
  type ChessLastMove,
  type ChessResult,
  type ChessState,
} from "@transcendence/game-protocol";
import type { Game, PlayerId } from "../engine/game.ts";

export interface TimeControl {
  /** Starting clock for each player, in milliseconds. */
  initialMs: number;
  /** Bonus time added to a player's clock after each legal move, in milliseconds. */
  incrementMs: number;
}

/** Default Phase 1 time control: 15+0 (15 minutes, no increment). */
export const defaultTimeControl: TimeControl = {
  initialMs: 15 * 60 * 1000,
  incrementMs: 0,
};

export interface ChessGameOptions {
  /** Optional starting FEN (mostly used in tests). */
  fen?: string;
  /** Clock settings; defaults to 15+0. */
  timeControl?: TimeControl;
}

// Absorbs tiny floating-point remainders when many fixed steps (e.g. 30 * 1/30s) reach 0.
const clockEpsilonMs = 1e-6;

/**
 * Authoritative chess game. The server owns the board (via `chess.js`), assigns white and black
 * seats as players join, counts down both clocks in `update(dt)`, and validates every move,
 * resignation, and draw action.
 *
 * Input and state are `ChessInput` and `ChessState` from `@transcendence/game-protocol`.
 */
export class ChessGame implements Game {
  readonly #chess: Chess;
  readonly #incrementMs: number;
  #white: PlayerId | null = null;
  #black: PlayerId | null = null;
  #whiteTimeMs: number;
  #blackTimeMs: number;
  #lastMove: ChessLastMove | null = null;
  #drawOffer: ChessColor | null = null;
  #result: ChessResult | null = null;
  #reason: ChessEndReason | null = null;

  constructor(options: ChessGameOptions = {}) {
    const timeControl = options.timeControl ?? defaultTimeControl;
    this.#chess = new Chess(options.fen);
    this.#whiteTimeMs = timeControl.initialMs;
    this.#blackTimeMs = timeControl.initialMs;
    this.#incrementMs = timeControl.incrementMs;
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

    const color = this.#playerColor(player);
    if (color === null) return false;

    const parsed = chessInputSchema.safeParse(input);
    if (!parsed.success) return false;

    return this.#handleAction(color, parsed.data);
  }

  update(dt: number): void {
    if (this.#status() !== "playing" || dt <= 0) return;

    const elapsedMs = dt * 1000;
    if (this.#chess.turn() === "w") {
      this.#whiteTimeMs -= elapsedMs;
      if (this.#whiteTimeMs <= clockEpsilonMs) {
        this.#whiteTimeMs = 0;
        this.#finish("black", "timeout");
      }
    } else {
      this.#blackTimeMs -= elapsedMs;
      if (this.#blackTimeMs <= clockEpsilonMs) {
        this.#blackTimeMs = 0;
        this.#finish("white", "timeout");
      }
    }
  }

  isFinished(): boolean {
    return this.#result !== null;
  }

  snapshot(): ChessState {
    return {
      fen: this.#chess.fen(),
      turn: this.#chess.turn(),
      players: {
        white: this.#white,
        black: this.#black,
      },
      clocks: {
        whiteMs: Math.max(0, Math.round(this.#whiteTimeMs)),
        blackMs: Math.max(0, Math.round(this.#blackTimeMs)),
      },
      lastMove: this.#lastMove,
      inCheck: this.#chess.inCheck(),
      drawOffer: this.#drawOffer,
      status: this.#status(),
      result: this.#result,
      reason: this.#reason,
    };
  }

  #status(): ChessState["status"] {
    if (this.#result !== null) return "finished";
    if (this.#white === null || this.#black === null) return "waiting";
    return "playing";
  }

  #playerColor(player: PlayerId): ChessColor | null {
    if (player === this.#white) return "w";
    if (player === this.#black) return "b";
    return null;
  }

  #handleAction(color: ChessColor, action: ChessInput): boolean {
    if (action.type === "move") return this.#handleMove(color, action);
    if (action.type === "resign") return this.#handleResign(color);
    if (action.type === "draw_offer") return this.#handleDrawOffer(color);
    if (action.type === "draw_accept") return this.#handleDrawAccept(color);
    return this.#handleDrawDecline(color);
  }

  #handleMove(color: ChessColor, action: Extract<ChessInput, { type: "move" }>): boolean {
    if (color !== this.#chess.turn()) return false;

    const { from, to, promotion } = action;
    try {
      const move = this.#chess.move(promotion ? { from, to, promotion } : { from, to });
      this.#lastMove = { from: move.from, to: move.to, san: move.san };
    } catch {
      return false;
    }

    if (color === "w") {
      this.#whiteTimeMs += this.#incrementMs;
    } else {
      this.#blackTimeMs += this.#incrementMs;
    }

    // A pending draw offer expires once the offerer's opponent plays a move.
    if (this.#drawOffer !== null && this.#drawOffer !== color) {
      this.#drawOffer = null;
    }

    this.#checkBoardEnding(color);
    return true;
  }

  #handleResign(color: ChessColor): boolean {
    const winner = color === "w" ? "black" : "white";
    this.#finish(winner, "resign");
    return true;
  }

  #handleDrawOffer(color: ChessColor): boolean {
    if (this.#drawOffer !== null) return false;
    this.#drawOffer = color;
    return true;
  }

  #handleDrawAccept(color: ChessColor): boolean {
    if (this.#drawOffer === null || this.#drawOffer === color) return false;
    this.#finish("draw", "draw_agreement");
    return true;
  }

  #handleDrawDecline(color: ChessColor): boolean {
    if (this.#drawOffer === null || this.#drawOffer === color) return false;
    this.#drawOffer = null;
    return true;
  }

  #checkBoardEnding(moverColor: ChessColor): void {
    if (this.#chess.isCheckmate()) {
      const winner = moverColor === "w" ? "white" : "black";
      this.#finish(winner, "checkmate");
    } else if (this.#chess.isStalemate()) {
      this.#finish("draw", "stalemate");
    } else if (this.#chess.isInsufficientMaterial()) {
      this.#finish("draw", "insufficient_material");
    } else if (this.#chess.isThreefoldRepetition()) {
      this.#finish("draw", "threefold_repetition");
    } else if (this.#chess.isDrawByFiftyMoves()) {
      this.#finish("draw", "fifty_move_rule");
    }
  }

  #finish(result: ChessResult, reason: ChessEndReason): void {
    this.#result = result;
    this.#reason = reason;
    this.#drawOffer = null;
  }
}
