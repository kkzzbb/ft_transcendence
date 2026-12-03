import type { SandboxInput } from "@transcendence/game-protocol";

const directions: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};

/** True for the keys the game uses, so the page can stop them from scrolling. */
export function isGameKey(code: string): boolean {
  return code in directions;
}

/** Turns the set of held keys (KeyboardEvent.code) into a direction for the server. */
export function directionFromKeys(held: ReadonlySet<string>): SandboxInput {
  let x = 0;
  let y = 0;
  for (const code of held) {
    const direction = directions[code];
    if (direction) {
      x += direction[0];
      y += direction[1];
    }
  }
  return { x: Math.sign(x), y: Math.sign(y) };
}
