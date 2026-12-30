import type { FixedStep } from "./fixedStep.ts";

/** Anything driven by the fixed-step game loop (a single Room or a Lobby managing many rooms). */
export interface Tickable {
  step(dt: number): void;
  publish(): void;
}

/**
 * One turn of the game loop: run as many fixed steps as real time allows, then broadcast the
 * state if anything changed. `now` returns seconds; tests pass a fake clock.
 *
 * main.ts calls the returned function on a timer. Node runs it on the same thread as the network
 * callbacks, never at the same time, so the game needs no locks and no event queue.
 */
export function createTicker(target: Tickable, stepper: FixedStep, now: () => number): () => void {
  let last = now();
  return () => {
    const current = now();
    const steps = stepper.advance(current - last);
    last = current;
    for (let i = 0; i < steps; i++) target.step(stepper.dt);
    if (steps > 0) target.publish();
  };
}
