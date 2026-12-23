import type { ChessState } from "@transcendence/game-protocol";
import { useGame } from "./useGame.ts";

function seatForPlayer(
  player: number | undefined,
  state: ChessState | undefined,
): "white" | "black" | "spectator" | undefined {
  if (player === undefined || !state) return undefined;
  if (state.players.white === player) return "white";
  if (state.players.black === player) return "black";
  return "spectator";
}

/** Temporary view of the live chess state until the full board UI (#34–#36) replaces it. */
export function GameView() {
  const { connection, player, state } = useGame();
  const seat = seatForPlayer(player, state);

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-900 p-4">
      <p className="text-sm text-slate-400">
        Game server: {connection}
        {player !== undefined && ` · player ${String(player)}`}
        {seat !== undefined && ` (${seat})`}
      </p>
      {state && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-slate-400">Status</dt>
          <dd>{state.status}</dd>
          <dt className="text-slate-400">Turn</dt>
          <dd>{state.turn === "w" ? "White" : "Black"}</dd>
          <dt className="text-slate-400">Clocks</dt>
          <dd>
            White {Math.ceil(state.clocks.whiteMs / 1000)}s · Black{" "}
            {Math.ceil(state.clocks.blackMs / 1000)}s
          </dd>
          <dt className="text-slate-400">FEN</dt>
          <dd className="break-all font-mono text-xs text-slate-300">{state.fen}</dd>
          {state.lastMove && (
            <>
              <dt className="text-slate-400">Last move</dt>
              <dd>{state.lastMove.san}</dd>
            </>
          )}
          {state.result && state.reason && (
            <>
              <dt className="text-slate-400">Result</dt>
              <dd>
                {state.result} ({state.reason})
              </dd>
            </>
          )}
        </dl>
      )}
    </section>
  );
}
