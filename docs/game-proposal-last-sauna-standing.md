# Project Blueprint: Last Sauna Standing (ft_transcendence)

A sauna race for 1 to 4 ducks. Every duck has its own sauna that keeps cooling down. Find the
tools, heat your sauna, and be the first to reach 100°C. A game takes about 2 to 2.5 minutes, so
evaluators never sit through a long match.

There is a playable local split-screen prototype. This document describes the game and how it
fits the setup already in this repository: TypeScript everywhere, a `ws` game server, an Express
API, PostgreSQL and nginx.

## 1. The game

### Goal

| Result | Condition                                                       |
| ------ | --------------------------------------------------------------- |
| Win    | Your sauna reaches 100°C first                                  |
| Win    | Every other duck has frozen and you are the last one still warm |
| Lose   | Your sauna drops to 0°C: the duck freezes and is out            |
| Draw   | Every sauna goes cold                                           |

### Rules and numbers

| Rule                     | Value                                                                            |
| ------------------------ | -------------------------------------------------------------------------------- |
| Starting temperature     | 20°C                                                                             |
| Cooling                  | −1°C every 10 seconds (hard mode: every 2 seconds)                               |
| Ladle of water on stones | +10°C, unlimited refills                                                         |
| Birch whisk              | +20°C, then 60 seconds to recharge                                               |
| Ice bucket (attack)      | −15°C to the warmest rival, then 45 s to recharge; cannot push a rival below 1°C |
| Win at                   | 100°C                                                                            |
| Freeze at                | 0°C (a duck with no items lasts 200 s)                                           |
| Players                  | 1 to 4, each a person or AI                                                      |

### Game loop

1. **Search crates.** Each sauna has 8 crates. Their contents are shuffled separately for every
   duck: 1 ladle, 1 birch whisk, 1 ice bucket (only with 2 or more ducks; otherwise a snack), 1
   snack that does nothing (baked egg, banana milk, spare towel, iced sikhye) and 4 empty crates.
2. **Fill the ladle** at the hand pump in the bottom-left corner.
3. **Pour it on the stove stones** in the middle of the room for +10°C.
4. **Whisk with the birch** anywhere for +20°C, once a minute.
5. **Throw the ice bucket** to cool the warmest rival by 15°C, once every 45 seconds.
6. Repeat until someone reaches 100°C.

### Ice bucket

- Found in a crate, like the ladle and birch. Used anywhere with the Ice key.
- It hits the rival whose sauna is warmest right now, so it naturally slows down the leader. If
  two rivals are tied, it hits the one first in seat order.
- On the target: −15°C, an icy wave sweeps across their screen, their duck shivers, and a banner
  names the attacker ("−15°C Ice bucket from 2P!").
- Recharges for 45 seconds after each throw and cannot push a rival below 1°C, so it never
  freezes anyone out by itself. Frozen ducks cannot be targeted.
- **Why −15°C:** it sits between one pour (+10) and one birch (+20), so a hit hurts but can be won
  back in about two pump-and-pour cycles.
- In a solo game there are no rivals, so the ice bucket is replaced by a snack.

### Mini-games

**Crates: shell game.** Three upside-down wooden sauna cups lift to show which one hides a brass
key, then drop and swap places 5 times (0.34 s per swap). Pick a cup with ◀ ▶ and lift it with Use
or ▼; ▲ backs out. Right cup: the crate opens. Wrong cup: both cups lift to show where the key
was, then it reshuffles, which costs about 3 seconds.

**Water: hand pump.** Tap ◀ and ▶ in turn to work the handle. A steady rhythm is fastest: a stroke
after a short pause (≥ 0.13 s) fills 1/8 of the ladle; mashing fills less than half as much per
stroke. Pressing the same side twice does nothing ("Other side!"). The water slowly drains if you
stop pumping. The panel shows the handle rocking, water spurting into the ladle, a fill gauge and
the next key.

### Effects

| Moment            | What you see                                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| Item found        | Amber sparks, flash, shake, "Ladle found!" / "Birch whisk found!"                                                     |
| Empty crate       | Dust puff, "Empty…"                                                                                                   |
| Pour (+10°C)      | Steam burst off the stones, ember sparks, camera punch-in, "+10°C Löyly!"                                             |
| Ice bucket thrown | Thrower: bucket swing, "Ice sent to 2P!". Target: icy wave, frost edges, shiver, "−15°C Ice bucket from 1P!"          |
| Birch (+20°C)     | Leaf storm: duck spins, 170 leaves spiral out, two shockwave rings, green flash, camera punch-in, "+20°C Leaf storm!" |
| Getting hot       | Steam haze thickens, stove glow grows                                                                                 |
| Getting cold      | Below 12°C the screen frosts over and the duck shivers                                                                |
| Frozen            | Duck sealed in an ice cube, "FROZEN" banner                                                                           |
| Win               | Confetti, "100°C!" banner, results screen                                                                             |

The camera eases in slightly during mini-games and punches in on pours and the leaf storm.

### Room and screen

One 22 × 14 tile sauna room, the same layout for every duck: two tiers of benches along the back
wall, a 2 × 2 stove with stones in the centre, the water bucket and hand pump in the bottom-left
corner, 8 crates around the walls and floor, and a sand hourglass and wall thermometer as
decoration.

Each view shows:

- **Top left:** player name, ladle slot ("full" when it has water), birch slot and ice bucket
  slot, each with a recharge ring.
- **Top right:** thermometer with the 100°C mark, current temperature, degrees to go, time to the
  next drop, game clock.
- **Bottom:** a hint for the action you can take right now.

| Players (local) | Layout                                         |
| --------------- | ---------------------------------------------- |
| 1               | Full screen                                    |
| 2               | Left and right halves                          |
| 3–4             | 2 × 2 grid (an empty seat shows a placeholder) |

### Controls

| Player | Move · choose a cup · pump | Use (open, lift, pour) | Birch | Ice bucket |
| ------ | -------------------------- | ---------------------- | ----- | ---------- |
| 1P     | W A S D                    | E                      | Q     | Z          |
| 2P     | Arrow keys                 | Enter or /             | .     | ,          |
| 3P     | I J K L                    | U                      | O     | P          |
| 4P     | T F G H                    | R                      | Y     | V          |

1P also has on-screen touch buttons. Locally, pressing any key of a player hands that duck to a
person. Online, every player uses the 1P keys in their own browser.

### Options

- **Cooling:** normal (1°C every 10 s) or hard (1°C every 2 s).
- **Seats:** each seat can be You, AI or Off. Adding or removing a duck starts a new game.

### Modes for the project

| Mode         | Players                  | Notes                                                      |
| ------------ | ------------------------ | ---------------------------------------------------------- |
| Online match | 2–4, people and AI ducks | Each player sees only their own room                       |
| Practice     | 1 person + 0–3 AI ducks  | Solo works too (no ice bucket)                             |
| Ranked duel  | 1 v 1                    | Changes ELO                                                |
| Spectate     | any                      | Watches all rooms at once in the 2 × 2 split-screen layout |
| Tournament   | 4 or 8 (stretch)         | Knockout bracket of 4-duck heats or duels                  |

The local split screen stays useful: it becomes the spectator view.

## 2. System Architecture & Tech Stack

| Service           | Technology                                   | Responsibility                                                                                                                                                          |
| :---------------- | :------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Reverse Proxy** | **nginx**                                    | Terminates HTTPS (TLS), serves the built web app, forwards `/api` and upgrades `/game` to WebSocket (`wss://`). The only service with a public port.                    |
| **Frontend UI**   | **Vite + React (TypeScript) + Tailwind CSS** | Draws the sauna rooms on a canvas, the split-screen view, HUD (thermometer, item slots, recharge rings), shell game and pump panels, effects, lobby, profiles and chat. |
| **API Backend**   | **Express (TypeScript, Node 22)**            | REST routes, sign-up and login (JWT), OAuth 2.0, avatars, friends, chat, match history, stats and ELO.                                                                  |
| **Game Server**   | **Node 22 + `ws` (TypeScript)**              | The authoritative real-time engine: temperatures, cooling, items, ice bucket targeting, mini-game results, AI ducks and win check, one room per match at 30 ticks/s.    |
| **Database**      | **PostgreSQL 18**                            | Permanent storage for users, hashed passwords, friendships, private messages, match history and ratings.                                                                |

The services are the ones already in `compose.yaml`. Only nginx publishes a port.

```
[ Browsers (players and spectators) ]
        |  HTTPS / WSS (port 8443)
        v
+-------------------------------------------------------------+
|                         nginx                               |
|   /  -> built web app    /api -> api    /game -> game       |
+-------------------------------------------------------------+
        |                      |                    |
        v                      v                    v
+---------------+    +------------------+   +---------------------+
|  web (static) |    |  api (Express)   |<--|  game (Node + ws)   |
|  canvas, split|    |  auth, users,    |   |  temperatures,      |
|  view, mini-  |    |  friends, chat,  |   |  items, mini-games, |
|  game panels  |    |  match history   |   |  AI ducks, rooms    |
+---------------+    +--------+---------+   +---------------------+
                              |               posts match results
                              v               on the internal network
                     +------------------+
                     | db (PostgreSQL)  |
                     +------------------+
```

| Part                | Where it lives                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| Rules and timers    | Game server (`apps/game/src/games`): temperature, cooling, items, ice targeting, mini-game results, win check |
| Rooms and network   | Game server (`apps/game/src/engine`, `src/net`): one room per match, WebSocket messages                       |
| Drawing and effects | Web app (`apps/web`): canvas, split view, shell game and pump panels, leaf storm                              |
| Accounts and stats  | API (`apps/api`) and PostgreSQL: players, match history, wins                                                 |
| Message shapes      | `packages/game-protocol`: shared by the web app and the game server                                           |

### Who does what

- **The game server is the truth.** One `LastSaunaStanding` class implements the existing `Game`
  interface (`onJoin`, `onLeave`, `onInput`, `update`, `snapshot`) and replaces the `Sandbox`
  placeholder in `main.ts`. Every timer in the rules (cooling, recharges, water draining, swap
  timing) advances in `update(dt)` with the fixed `dt`, so tests replay a whole game exactly.
- **Crate shuffles and cup swaps use a seeded random generator** inside the game, never
  `Math.random()`, so the same seed always gives the same game in tests.
- **The browser is a renderer.** It sends key presses and draws what the server sends. It never
  changes a temperature, opens a crate or picks an ice target by itself. Effects (leaf storm,
  icy wave, banners) are triggered by events in the server's state.
- **The API owns the database.** When a game ends, the game server sends the result to an
  internal API route over the Docker network (not routed by nginx). Only the API holds database
  credentials.
- **One login for both.** The API issues a JWT in an HTTP-only cookie. The WebSocket upgrade to
  `/game` carries that cookie and the game server verifies it with the same secret (`JWT_SECRET`
  in `.env`). No token appears in a URL.

## 3. AI ducks

AI ducks send the same inputs a person would (move, use, birch, ice) through `onInput`, and see
only what a person sees.

- Search crates until it has the ladle, then keep cycling pump → stove.
- Use the birch as soon as it is ready.
- Throw the ice bucket when a rival is ahead of it, or when a rival gets within 25°C of winning.
- Pick the right cup in the shell game about 72% of the time, after a short "thinking" delay.
- Pump with a steady rhythm, with an occasional pause.

Difficulty levels for the AI module can come from the same knobs: cup accuracy, thinking delay,
pump rhythm and how smartly it times the ice bucket.

## 4. Real-time data flow

The wire format is the one already in `packages/game-protocol`; the game adds its own input and
state schemas (`lastSaunaInputSchema`, `lastSaunaStateSchema`). Field names below are a sketch.

1. **Input.** A player presses a key. The browser sends a small message only when keys change,
   e.g. `{"type":"input","data":{"move":{"x":-1,"y":0},"use":false,"birch":false,"ice":false}}`.
2. **Validation.** `onInput` parses it with the Zod schema and returns `false` on anything odd.
   An action that is not allowed right now (birch still recharging, pouring with an empty ladle)
   is simply ignored.
3. **Simulation.** `update(dt)`: move ducks, run the open mini-game, apply cooling and recharges,
   resolve ice bucket hits, check for 100°C, freezes and draws.
4. **Broadcast.** Each player receives their own room in full (duck, crates, items, mini-game)
   plus every duck's temperature and status for the rival thermometers. Spectators receive every
   room. A short `events` list (`"pour"`, `"leafStorm"`, `"iceHit"` with the attacker's seat)
   tells the web app which effect to play.
5. **Game end.** The server broadcasts the result and sends
   `{ players, placements, finalTemps, durationMs, cooling }` to the API, which stores the match
   and updates ELO for ranked duels.

Lobby messages (`queue`, `ready`, `matchFound`, `spectate`) go in `packages/game-protocol` too.

### Things that change when the game goes online

- **Pump rhythm and network jitter.** The pump rewards a ≥ 0.13 s pause between strokes. If the
  server times strokes by when messages arrive, network jitter could turn a steady rhythm into
  "mashing". Options: count strokes per server tick (30 ticks/s gives 33 ms steps) with a
  tolerance, or let the client send its own stroke timestamps and have the server check they are
  plausible.
- **The shell game cannot be fully secret.** The browser must animate the swaps, so it knows where
  the key ends up; a modified client could always pick right. The stakes are low (about 3 seconds
  per miss), but the server still decides the swaps and checks the pick.
- **Each player sees only their own room**, so the server sends a different `state` to each
  player instead of one broadcast. The current `Room` broadcasts one snapshot; it needs a
  per-player snapshot.

## 5. Database (first draft)

| Table           | Main columns                                                               |
| --------------- | -------------------------------------------------------------------------- |
| `users`         | id, username, email, password hash, avatar, rating, created_at             |
| `friendships`   | user_id, friend_id, status (pending / accepted)                            |
| `messages`      | id, from_id, to_id, body, sent_at                                          |
| `matches`       | id, cooling (normal / hard), started_at, duration_ms, result (win / draw)  |
| `match_players` | match_id, seat, user_id (null for AI), placement, final_temp, rating_delta |

The schema is documented in the README's "Database Schema" section as tables are added.

## 6. ft_transcendence module mapping

Check the exact module names and points against the current subject before we commit. 14 points
are needed to pass.

| Category  | Module                                                      | Type  | Points |
| --------- | ----------------------------------------------------------- | ----- | ------ |
| Web       | Frameworks for frontend and backend (React + Express)       | Major | 2      |
| Web       | Real-time features with WebSockets (`ws`)                   | Major | 2      |
| Web       | Users interact (chat, profiles, friends)                    | Major | 2      |
| User mgmt | Standard user management (avatars, profile, online status)  | Major | 2      |
| User mgmt | OAuth 2.0 (google)                                          | Minor | 1      |
| User mgmt | Game statistics and match history (wins, temperatures, ELO) | Minor | 1      |
| Gaming    | Complete web-based game (Last Sauna Standing)               | Major | 2      |
| Gaming    | Remote players (online play, reconnection)                  | Major | 2      |
| Gaming    | Multiplayer, 3+ players in one match (4 ducks)              | Major | 2      |
| Gaming    | Game customization (cooling speed, seats)                   | Minor | 1      |
| Gaming    | Spectator mode (2 × 2 view of every room)                   | Minor | 1      |
| Gaming    | Tournament system (stretch)                                 | Minor | 1      |
| AI        | AI opponent (AI ducks, same inputs as a person)             | Major | 2      |
| Web       | ORM for the database (only if we adopt one)                 | Minor | 1      |
| **Total** |                                                             |       | **22** |

The modules the game supports best: web-based game, remote players, multiplayer (3+), AI
opponent, game customization and game statistics. Together with frameworks and WebSockets that is
already 16 points; the rest are stretch goals.

## 7. Suggested order of work

Each step is one issue and one pull request.

1. Protocol schemas in `packages/game-protocol`, with tests.
2. `LastSaunaStanding` rules without mini-games: temperatures, cooling, items, ice bucket, win,
   freeze and draw (replaces `Sandbox`).
3. Per-player snapshots in the game server's `Room`.
4. Shell game and hand pump on the server, with tests.
5. Web app: canvas room, HUD, mini-game panels; playable through Docker.
6. AI ducks.
7. Effects: steam, leaf storm, icy wave, frost, frozen, confetti.
8. Users and login in the API, then the game server checks the JWT.
9. Lobby, matchmaking, reconnection, match history and stats.
10. Spectator view, friends and chat, options, tournaments.

## 8. Results so far

In an AI-only test, a game took about 2 to 2.5 minutes. One run ended 100°C to 77°C (2:19),
another 100°C to 95°C (2:36).

Not yet tested: a full game played by people, and the 3–4 player layout with the hand pump and
leaf storm. The ice bucket is designed here but not yet in the playable prototype.

## 9. Open questions

- **Balance:** once a duck has the ladle, freezing is unlikely. Ideas for more tension: cooling
  that speeds up over time, a bucket that runs dry, or stones that crack when overheated.
- **Ice bucket:** to be tuned in play. Options: a defence (a towel that blocks one hit), letting
  the thrower choose the target, or making it single-use.
- **Pump timing online:** server ticks or client timestamps (see section 4).
- **ORM:** adopt one for the extra point, or keep the plain `postgres` driver already in the API?
