/**
 * Turns real elapsed time into a whole number of fixed-size simulation steps.
 *
 * Games are simulated with a constant `dt` so they behave the same on every machine and every
 * run. Leftover time carries over to the next call. If the server falls far behind (a long pause,
 * a debugger), at most `maxSteps` are run and the rest is dropped instead of trying to catch up.
 */
export class FixedStep {
  readonly dt: number;
  readonly #maxSteps: number;
  #accumulator = 0;

  constructor(dt: number, maxSteps: number) {
    if (!(dt > 0) || !Number.isInteger(maxSteps) || maxSteps < 1) {
      throw new RangeError("FixedStep needs dt > 0 and a whole maxSteps >= 1");
    }
    this.dt = dt;
    this.#maxSteps = maxSteps;
  }

  /** Adds `elapsed` seconds of real time; returns how many steps of `dt` to run now. */
  advance(elapsed: number): number {
    if (elapsed > 0) this.#accumulator += elapsed;
    let steps = 0;
    while (this.#accumulator >= this.dt && steps < this.#maxSteps) {
      this.#accumulator -= this.dt;
      steps++;
    }
    if (steps === this.#maxSteps && this.#accumulator >= this.dt) {
      this.#accumulator = 0; // too far behind: drop the backlog
    }
    return steps;
  }
}
