# Step 5: Game server (C++)

## What

`apps/game`: the authoritative game server. Browsers connect to it over WebSocket, send their
input, and receive the game state many times per second. The real game isn't chosen yet, so it
runs a placeholder called **Sandbox**: every player is a dot that moves around an arena.

| Path                         | Purpose                                                              |
| ---------------------------- | -------------------------------------------------------------------- |
| `src/engine/game.hpp`        | The `Game` interface every game implements                           |
| `src/engine/fixed_step.*`    | Turns real time into fixed-size simulation steps                     |
| `src/engine/event_queue.hpp` | Hands network events to the game loop thread                         |
| `src/engine/room.*`          | Runs one `Game`, speaks the JSON protocol, sends through an `Outbox` |
| `src/games/sandbox.*`        | The placeholder game                                                 |
| `src/net/ws_server.*`        | WebSocket server (IXWebSocket); the real `Outbox`                    |
| `src/config.*`               | Reads `GAME_PORT` (default 4000) and `GAME_TICK_RATE` (default 30)   |
| `src/main.cpp`               | Wires everything together and runs the game loop                     |
| `tests/`                     | Unit tests (doctest) for everything except the network layer         |
| `CMakePresets.json`          | `debug` (sanitizers + tests) and `release` builds                    |
| `/.clang-format`             | C++ formatting rules (at the repository root so editors find it)     |

## How

**The game loop.** `main.cpp` runs one loop on one thread, `GAME_TICK_RATE` times per second:

1. Take every event the network threads queued (join, leave, message) and give it to the `Room`.
2. Ask `FixedStep` how many steps of `1 / GAME_TICK_RATE` seconds have passed and run that many
   `Game::update(dt)` calls.
3. Broadcast the new state to every player.

**The protocol** is JSON text over WebSocket:

| Direction       | Message                                      |
| --------------- | -------------------------------------------- |
| client → server | `{"type":"input","data":{...}}`              |
| server → client | `{"type":"welcome","player":1}`              |
| server → client | `{"type":"state","tick":42,"state":{...}}`   |
| server → client | `{"type":"error","message":"invalid input"}` |

What goes in `data` and `state` is up to each game. For Sandbox, `data` is a direction
`{"x":1,"y":0}` and `state` is `{"width":800,"height":600,"players":[{"id":1,"x":400,"y":300}]}`.

**Adding the real game** means writing one class that implements `Game` (`onJoin`, `onLeave`,
`onInput`, `update`, `snapshot`), adding it to `CMakeLists.txt`, and creating it in `main.cpp`
instead of `Sandbox`. The engine, the network and the loop stay the same.

**Libraries** are downloaded by CMake (`FetchContent`) at a pinned release, so there is nothing to
install by hand: [IXWebSocket](https://github.com/machinezone/IXWebSocket) for WebSocket,
[nlohmann/json](https://github.com/nlohmann/json) for JSON, [doctest](https://github.com/doctest/doctest)
for tests.

Build, test and run, from `apps/game`:

```bash
cmake --preset debug && cmake --build --preset debug -j
```

```bash
ctest --preset debug
```

```bash
./build/debug/sauna_game
```

Format before committing (Prettier does not touch C++):

```bash
clang-format -i $(git ls-files 'apps/game/*.cpp' 'apps/game/*.hpp')
```

## Why

- **The server is authoritative.** Clients send only what the player pressed; the server decides
  what happens. A modified client cannot teleport or give itself points.
- **Fixed time step.** Every update uses the same `dt`, so the game behaves the same on a fast
  laptop and a slow VM, and a test that runs ten steps always gets the same result. If the server
  stalls, it runs at most five steps to catch up and drops the rest instead of freezing.
- **One thread owns the game.** Network threads only push events into a queue. The game code
  never needs a lock, which removes a whole class of bugs.
- **The engine doesn't know the game, and the game doesn't know the network.** `Room` talks to an
  `Outbox` interface, so tests check the protocol with a fake and no sockets. Swapping Sandbox
  for the real game touches one line of `main.cpp`.
- **Never trust input.** `Room` rejects messages over 4 KB and anything that is not a JSON object
  with a `type`; each `Game` checks every field of `data` (Sandbox even rejects infinity). Bad
  input gets an error message, never a crash.
- **Warnings are errors, and debug builds use sanitizers.** `-Werror` plus AddressSanitizer and
  UndefinedBehaviorSanitizer catch memory and undefined-behaviour bugs when the tests run, long
  before they show up as a random crash during a match.
- **No TLS here.** nginx terminates HTTPS and WSS in front of the game server (step 7), so the
  game server only speaks plain WebSocket inside the Docker network.
