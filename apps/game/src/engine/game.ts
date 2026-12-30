export type PlayerId = number;

/**
 * The rules of one game. The engine owns the clock and the network; a Game only reacts to
 * players joining, leaving and sending input, and advances its state by a fixed time step.
 */
export interface Game {
  onJoin(player: PlayerId): void;
  onLeave(player: PlayerId): void;

  /**
   * `input` is the client's `data` field, parsed from JSON but not validated: check every field
   * (with a schema from `@transcendence/game-protocol`). Return false to reject it; the client
   * gets an error message.
   */
  onInput(player: PlayerId, input: unknown): boolean;

  /** Advances the simulation by `dt` seconds. Always called with the same `dt`. */
  update(dt: number): void;

  /** The state every client needs to draw the current frame. Must be JSON-serialisable. */
  snapshot(): unknown;

  /** Optional: true once the game has ended and its room can be removed after the final publish. */
  isFinished?(): boolean;
}
