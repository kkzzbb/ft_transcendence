import { readConfig } from "./config.ts";
import { FixedStep } from "./engine/fixedStep.ts";
import { Lobby } from "./engine/lobby.ts";
import { createTicker } from "./engine/ticker.ts";
import { ChessGame } from "./games/chess.ts";
import { WsServer } from "./net/wsServer.ts";

const config = readConfig(process.env);

const server = new WsServer();
const lobby = new Lobby({
  createGame: () => new ChessGame(),
  sender: server,
});
const stepper = new FixedStep(1 / config.tickRate, 5);
const tick = createTicker(lobby, stepper, () => performance.now() / 1000);

await server.listen(config.port, lobby);
const timer = setInterval(tick, 1000 / config.tickRate);
console.log(
  `game server listening on :${String(config.port)} at ${String(config.tickRate)} ticks/s`,
);

// Docker stops containers with SIGTERM; close the connections and exit cleanly.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    console.log("game server stopping");
    clearInterval(timer);
    void server.close().finally(() => process.exit(0));
  });
}
