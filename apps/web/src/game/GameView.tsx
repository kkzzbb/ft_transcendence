import { useEffect, useRef } from "react";
import { directionFromKeys, isGameKey } from "./input.ts";
import { useGame } from "./useGame.ts";

/** Draws the Sandbox placeholder (until chess) and sends the arrow keys / WASD to the server. */
export function GameView() {
  const { connection, player, state, sendInput } = useGame();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Keyboard: send the new direction whenever the set of held keys changes.
  useEffect(() => {
    const held = new Set<string>();
    const update = (event: KeyboardEvent, down: boolean) => {
      if (!isGameKey(event.code)) return;
      event.preventDefault();
      const changed = down ? !held.has(event.code) : held.has(event.code);
      if (down) held.add(event.code);
      else held.delete(event.code);
      if (changed) sendInput(directionFromKeys(held));
    };
    const onDown = (event: KeyboardEvent) => {
      update(event, true);
    };
    const onUp = (event: KeyboardEvent) => {
      update(event, false);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [sendInput]);

  // Drawing: redraw whenever a new state arrives.
  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context || !state) return;
    context.clearRect(0, 0, state.width, state.height);
    for (const dot of state.players) {
      context.fillStyle = dot.id === player ? "#34d399" : "#94a3b8";
      context.beginPath();
      context.arc(dot.x, dot.y, 12, 0, Math.PI * 2);
      context.fill();
    }
  }, [state, player]);

  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm text-slate-400">
        Game server: {connection}
        {player !== undefined && ` · you are player ${String(player)} (green)`} · move with WASD or
        the arrow keys
      </p>
      <canvas
        ref={canvasRef}
        width={state?.width ?? 800}
        height={state?.height ?? 600}
        className="w-full max-w-3xl rounded-lg border border-slate-800 bg-slate-900"
      />
    </section>
  );
}
