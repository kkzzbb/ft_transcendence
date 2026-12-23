# Step 5: Game server

## What

`apps/game`: the authoritative game server, in TypeScript on Node 22. Browsers connect to it over
WebSocket, send their moves, and receive the chess game state. Rules and legality are handled by
`chess.js` inside `ChessGame`.

| Path                      | Purpose                                                                      |
| ------------------------- | ---------------------------------------------------------------------------- |
| `src/engine/game.ts`      | The `Game` interface every game implements                                   |
| `src/engine/fixedStep.ts` | Turns real time into fixed-size simulation steps                             |
| `src/engine/ticker.ts`    | One turn of the game loop: step, then broadcast                              |
| `src/engine/room.ts`      | Runs one `Game`, speaks the protocol, sends through an `Outbox`              |
| `src/games/chess.ts`      | Authoritative chess game backed by `chess.js`                                |
| `src/net/wsServer.ts`     | WebSocket server ([ws](https://github.com/websockets/ws)); the real `Outbox` |
| `src/config.ts`           | Reads `GAME_PORT` (default 4000) and `GAME_TICK_RATE` (default 30)           |
| `src/main.ts`             | The only file that reads the environment; wires everything up                |
| `src/**/*.test.ts`        | Vitest tests, next to the code                                               |

The game was first written in C++. The team moved it to TypeScript so the whole project uses one
language, one toolchain and one set of schemas (see "Why" below).

## How

**The game loop.** `main.ts` calls a ticker `GAME_TICK_RATE` times per second. Each call:

1. asks `FixedStep` how many steps of `1 / GAME_TICK_RATE` seconds have passed and runs that many
   `Game.update(dt)` calls;
2. broadcasts the new state to every player.

Joins, leaves and messages reach the `Room` directly from the WebSocket callbacks. Node runs
those callbacks and the ticker on one thread, one at a time, so the game never needs a lock.

**The protocol** is JSON text over WebSocket, defined once in `packages/game-protocol` and
imported by both the game server and the web app:

| Direction       | Message                                      |
| --------------- | -------------------------------------------- |
| client → server | `{"type":"input","data":{...}}`              |
| server → client | `{"type":"welcome","player":1}`              |
| server → client | `{"type":"state","tick":42,"state":{...}}`   |
| server → client | `{"type":"error","message":"invalid input"}` |

What goes in `data` and `state` is defined by the chess schemas in `packages/game-protocol`:

- `data` (`chessInputSchema`): a player action — `{"type":"move","from":"e2","to":"e4"}` (plus
  optional `"promotion":"q"|"r"|"b"|"n"`), `{"type":"resign"}`, `{"type":"draw_offer"}`,
  `{"type":"draw_accept"}`, or `{"type":"draw_decline"}`.
- `state` (`chessStateSchema`): the authoritative snapshot with `fen`, `turn` (`"w" | "b"`),
  `players` (`{ white, black }`), `clocks` (`{ whiteMs, blackMs }`), `lastMove`, `inCheck`,
  `drawOffer`, `status` (`"waiting" | "playing" | "finished"`), `result`, and `reason`.

`ChessGame` assigns the first two players to connect to white and black, counts down the active
player's clock in `update(dt)` (default `15+0`, with configurable initial time and increment),
rejects moves that fail schema validation, violate chess rules, or arrive out of turn, handles
resignations and draw offers (an offer expires if the offerer's opponent plays a move), and detects
every board and clock ending (`checkmate`, `timeout`, `resign`, `stalemate`,
`threefold_repetition`, `fifty_move_rule`, `insufficient_material`, `draw_agreement`). The engine,
the network, and the loop stay independent of chess rules.

Test and run:

```bash
pnpm --filter @transcendence/game test
```

```bash
pnpm --filter @transcendence/game dev
```

`dev` restarts the server when a file changes.

## Why

- **One language for everything.** The web app, the API and the game server are all TypeScript:
  one toolchain (pnpm, ESLint, Prettier, Vitest), one CI job, and every teammate can work on any
  part. No CMake, no compiler, no second formatter to install.
- **Shared schemas.** The server validates client messages with the same Zod schemas the browser
  uses to build them, so the protocol cannot drift between two hand-written copies.
- **Fast enough.** The game state is small and the tick rate is 30 per second; Node handles that
  easily. If the game ever needs more, the `Game` interface is the only thing to optimise.
- **The server is authoritative.** Clients send only what the player pressed; the server decides
  what happens. A modified client cannot make an illegal move or stop its own clock.
- **Fixed time step.** Every update uses the same `dt`, so the game behaves the same on a fast
  laptop and a slow VM, and a test that runs ten steps always gets the same result. If the server
  stalls, it runs at most five steps to catch up and drops the rest instead of freezing.
- **The engine doesn't know the game, and the game doesn't know the network or the clock.**
  `Room` talks to an `Outbox` interface and the ticker takes a `now()` function, so tests check
  the protocol, the chess rules, and the loop with fakes.
- **Never trust input.** `Room` rejects messages over 4 KB and anything that is not a valid client
  message; `ChessGame` checks every field of `data` with `chessInputSchema` and validates move
  legality and turn ownership with `chess.js`. Bad input gets an error message, never a crash.
- **No TLS here.** nginx terminates HTTPS and WSS in front of the game server (step 7), so the
  game server only speaks plain WebSocket inside the Docker network.
