import { sandboxInputSchema, type SandboxState } from "@transcendence/game-protocol";
import type { Game, PlayerId } from "../engine/game.ts";

export const sandboxWidth = 800;
export const sandboxHeight = 600;
export const sandboxSpeed = 200; // units per second

interface Dot {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * A placeholder game until chess replaces it: every player is a dot that moves in the
 * direction it last sent, inside a fixed arena. It exercises the whole pipeline (join, input,
 * fixed-step update, snapshot) and nothing more.
 *
 * Input and state are `SandboxInput` and `SandboxState` from `@transcendence/game-protocol`.
 */
export class Sandbox implements Game {
  readonly #dots = new Map<PlayerId, Dot>();

  onJoin(player: PlayerId): void {
    if (this.#dots.has(player)) return;
    this.#dots.set(player, { x: sandboxWidth / 2, y: sandboxHeight / 2, dirX: 0, dirY: 0 });
  }

  onLeave(player: PlayerId): void {
    this.#dots.delete(player);
  }

  onInput(player: PlayerId, input: unknown): boolean {
    const dot = this.#dots.get(player);
    const parsed = sandboxInputSchema.safeParse(input);
    if (!dot || !parsed.success) return false;
    let { x, y } = parsed.data;
    // Normalise so moving diagonally is not faster than moving straight.
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    dot.dirX = x;
    dot.dirY = y;
    return true;
  }

  update(dt: number): void {
    for (const dot of this.#dots.values()) {
      dot.x = clamp(dot.x + dot.dirX * sandboxSpeed * dt, 0, sandboxWidth);
      dot.y = clamp(dot.y + dot.dirY * sandboxSpeed * dt, 0, sandboxHeight);
    }
  }

  snapshot(): SandboxState {
    return {
      width: sandboxWidth,
      height: sandboxHeight,
      players: [...this.#dots].map(([id, dot]) => ({ id, x: dot.x, y: dot.y })),
    };
  }
}
