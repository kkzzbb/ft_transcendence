# ♟️ Project Blueprint: Rapid Chess Arena (`ft_transcendence`)

A fast-paced, **Chess.com-inspired** real-time multiplayer platform built for rapid games (3–15 minutes), social play, ELO matchmaking, multi-difficulty AI bots, and a signature **"3 vs. Bot: Battle for Humanity"** co-op tournament mode.

> This is the design we are aiming for, not a description of the code. What is built today, and
> the stack we actually use, are in the [README](../README.md) and [docs/setup/](setup/00-overview.md).
> The game server uses plain WebSockets ([`ws`](https://github.com/websockets/ws)) on the `/game`
> path, not Socket.io. Redis and Prisma below are ideas, not decisions yet.

---

## 1. Core Features & Gameplay Vision

To keep gameplay exciting and ensure peer-evaluators never get stuck in a 45-minute match, the entire platform is designed around **interactive, rapid-fire chess**:

### ⚡ Rapid & Blitz Time Controls (5–15 Min Max)

- **Presets:** Blitz (`3+2`, `5+0`), and Rapid (`10+0`, `15+10`).
- **Evaluator-Friendly:** Matches are guaranteed to finish quickly with server-authoritative countdown clocks, automatic flag (time-out) detection, draw offers, and resign buttons.

### 🤝 Chess.com Social Experience

- **Friends System:** Send/accept friend requests, view online/in-game status indicators, and send direct **1-click game challenges** to friends.
- **Private Messaging (Chat):** Real-time direct messages between users, plus or in-game chat and quick game invites directly from the chat window.
- **Profiles & Match History:** Custom avatars, win/loss/draw stats, interactive match history (with PGN move logs), and global **Leaderboards**.

### 📈 ELO Rating & Leaderboard System

- Every ranked match updates both players' ratings using the standard ELO formula.

### 🤖 Multi-Difficulty AI Opponents

- Powered by our custom **Minimax + Alpha-Beta Pruning + Piece-Square Tables** engine (zero external Stockfish API shortcuts, 100% explainable during evaluation):
  - **Easy (Novice):** Shallow search depth ($d = 1$) + occasional human-like random inaccuracies.
  - **Medium (Club Player):** Search depth ($d = 2$ or $3$) with material & positional awareness.
  - **Hard (Master Bot):** Deep search ($d = 4+$) with move ordering, quiescence search, and zero blunders.

### 🏆 Tournaments & "3 vs. Bot: Battle for Humanity"

- **Classic Rapid Tournaments:** 4-to-8 player knockout brackets with automated matchmaking and live bracket progression.
- **Special Mode — 3 vs. Bot ("Battle for Humanity"):**
  - Three human players team up simultaneously in a single room to defeat the **Hard Bot**.
  - **How it plays (Vote / Relay Chess):** On Humanity's turn, all 3 players see the same board, discuss in a shared Team Chat, and either **vote** on the next move within a 15-second turn clock (majority wins) or play **Turn-Relay** (Player 1 $\rightarrow$ Player 2 $\rightarrow$ Player 3 rotate turns).
  - _Bonus:_ Because 3+ players interact in the exact same live match, this can also satisfy the **Multiplayer (3+ Players)** Major Module!

---

## 2. System Architecture & Tech Stack

| Service             | Technology                                   | Responsibility                                                                                                                      |
| :------------------ | :------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- |
| **Reverse Proxy**   | **Nginx**                                    | Routes all traffic, terminates HTTPS (TLS/SSL), and handles WebSocket (`wss://`) upgrades.                                          |
| **Frontend UI**     | **Vite + React (TypeScript) + Tailwind CSS** | Renders the responsive Chess.com-style UI, interactive 8x8 chessboard, clocks, profiles, leaderboards, and chat.                    |
| **API Backend**     | **NestJS (TypeScript)**                      | Handles REST API routes, JWT & OAuth 2.0 authentication, avatar uploads, friend requests, and ELO/Leaderboard queries.              |
| **Game Server**     | **Node.js + `ws` (TypeScript)**              | The authoritative real-time engine. Validates chess moves, manages server clocks, matchmaking queues, chat rooms, and 3vBot voting. |
| **State & Pub/Sub** | **Redis**                                    | Stores live active game states (FEN + clocks) for instant reconnection and bridges events between `api-backend` and `game-server`.  |
| **Database**        | **PostgreSQL + Prisma ORM**                  | Permanent storage for users, hashed passwords, friendships, private messages, match history (PGN), tournaments, and ELO ratings.    |
| **AI Service**      | **C++ or Node.js Worker (TypeScript)**       | Isolated CPU-heavy container running our custom Minimax + Alpha-Beta engine so deep bot calculations never freeze live WebSockets.  |

```text
[ Browsers (Players & Spectators) ]
       | (Port 443 HTTPS / WSS)
       v
+---------------------------------------------------------------+
|                       gateway (Nginx)                         |
+--------+---------------------+--------------------------------+
         | /                   | /api/                 | /game
         v                     v                       v
+-----------------+   +-----------------+   +-------------------+
|    frontend     |   |   api-backend   |   |    game-server    |
| (React + Vite)  |   |    (NestJS)     |   |    (Node + ws)    |
+-----------------+   +--------+--------+   +---------+---------+
                               |                      |
                               |       +--------------+
                               v       v
                       +-----------------+
                       |      redis      | <--- Active Games & Pub/Sub
                       +-----------------+
                               |
                      +--------+---------+
                      |                  |
                      v                  v
             +-----------------+   +-------------------+
             |    database     |   |    ai-service     |
             |  (PostgreSQL)   |   | (Minimax Engine)  |
             +-----------------+   +-------------------+
```

---

## 3. Container Responsibilities & Relationships

### `gateway` (Nginx)

- **Role:** The traffic cop & security boundary.
- **Action:** Routes `https://localhost/` to `frontend`, `https://localhost/api/*` to `api-backend`, and upgrades `wss://localhost/game` connections to `game-server`.
- **Rule:** All external traffic enters strictly over HTTPS/WSS. No internal container ports are exposed directly to the public internet.

### `frontend` (The Client)

- **Role:** The interactive UI & "Dumb" Renderer.
- **Action:** Displays the chessboard, highlights legal moves locally for snappy UX, renders live countdown clocks, chat drawers, and tournament brackets.
- **Rule:** The client holds **zero authority** over the match outcome or clock. If a user tries to inspect-element and move a Pawn like a Queen, the server rejects the move and snaps the board back to the authoritative FEN string.

### `game-server` (The "Truth" State Setter)

- **Role:** The Authoritative Chess & Real-Time Engine.
- **Action:** Manages matchmaking queues, game rooms, spectator rooms, private chat rooms, and 3vBot voting timers.
- **Rule:** Maintains a lightweight `100ms` clock-check interval for active matches (instead of a heavy 60fps physics loop). Whenever a move arrives:
  1. Validates turn ownership and legal chess rules.
  2. Deducts elapsed time from the active player's clock and adds any increment (e.g., +2 seconds).
  3. Checks for Checkmate, Stalemate, Threefold Repetition, or Time-out.
  4. Saves the updated FEN string to Redis and broadcasts the new board state to both players and all spectators.

### `api-backend` (The Plumbing)

- **Role:** The Data & Identity Manager.
- **Action:** Handles signup/login (bcrypt + JWT), OAuth 2.0 (42/GitHub/Google), profile edits, avatar file uploads, friend lists, match history retrieval, and Leaderboard pagination.
- **Relationship:** Communicates with PostgreSQL via **Prisma ORM** and publishes presence/notification events to Redis.

### `database` (PostgreSQL)

- **Role:** Permanent Storage.
- **Action:** Persists `Users`, `Friendships`, `PrivateMessages`, `Matches` (storing PGN, winner, ELO delta, time control), and `Tournaments`.
- **Rule:** Only `api-backend` and `game-server` hold database credentials.

### `redis` (Active State & Pub/Sub)

- **Role:** The glue & fast memory layer.
- **Action:** Stores active games as `{ fen, pgn, whiteTimeMs, blackTimeMs, status }` so if a player refreshes their browser mid-match, they reconnect seamlessly without losing a second. Also synchronizes user online/offline status between `api-backend` and `game-server`.

### `ai-service` (Decoupled Minimax Engine)

- **Role:** The Compute Worker.
- **Action:** Receives a `{ fen, difficulty }` job from `game-server` (via Redis or internal HTTP), runs Minimax with Alpha-Beta Pruning, and returns the chosen move (e.g., `{ from: "g8", to: "f6" }`).
- **Rule:** Decoupled from `game-server` so that a deep Level-3 "Hard Bot" calculation (taking 1–2 seconds of CPU) never causes lag or dropped WebSocket pings for other players on the site.

---

## 4. The Real-Time Match Data Flow

### Standard 1v1 Rapid Match

1. **Move Generation:** Player A (White) drags their Knight from `g1` to `f3`.
2. **Client Transmission:** `frontend` sends a tiny WebSocket packet to `game-server`:
   `{ "event": "make_move", "gameId": "match_42", "from": "g1", "to": "f3" }`
3. **Server Authority:** `game-server` verifies Player A's JWT, confirms it is White's turn, validates that `g1 -> f3` is legal and doesn't leave White's King in check, and updates White's remaining clock.
4. **State Broadcast:** `game-server` updates Redis and broadcasts the new snapshot to Player A, Player B, and any Spectators in `room:match_42`:
   `{ "fen": "rnbqkbnr/...", "lastMove": "Nf3", "whiteTimeMs": 294500, "blackTimeMs": 300000, "status": "ONGOING" }`
5. **Match End & ELO:** If the move triggers Checkmate or a clock hits `0`, `game-server` calculates the new ELO ratings, writes the completed match + PGN to PostgreSQL, and broadcasts the Victory Modal.

### "3 vs. Bot: Battle for Humanity" Data Flow

1. **Humanity's Turn:** `game-server` opens a 15-second voting window for all 3 players in the room.
2. **Live Voting:** Each player clicks their proposed move; live arrows appear on the board showing what teammates voted for, while they coordinate in Team Chat.
3. **Move Execution:** When all 3 lock in (or the 15s timer expires), `game-server` executes the majority move and sends the resulting FEN string to `ai-service` (`difficulty: "HARD"`).
4. **Bot Counter-Attack:** `ai-service` computes the strongest counter-move, returns it to `game-server`, and `game-server` broadcasts the Bot's move (after a short 500ms human-like delay) back to all 3 players.

---

## 5. `ft_transcendence` Module Mapping (18–20 Points)

_(Minimum required to pass: **14 points**. This blueprint gives a comfortable 4–6 point buffer.)_

| Category      | Module                                                          | Type  |   Points   |
| :------------ | :-------------------------------------------------------------- | :---: | :--------: |
| **Web**       | Frameworks for Frontend & Backend (React + NestJS)              | Major |   **2**    |
| **Web**       | Real-Time Features using WebSockets (`ws`)                      | Major |   **2**    |
| **Web**       | Allow Users to Interact (Private Chat, Profiles, Friends)       | Major |   **2**    |
| **Web**       | Use an ORM for the Database (Prisma)                            | Minor |   **1**    |
| **User Mgmt** | Standard User Management (Avatars, Profile Edit, Online Status) | Major |   **2**    |
| **User Mgmt** | OAuth 2.0 Authentication (42 / GitHub / Google)                 | Minor |   **1**    |
| **User Mgmt** | Game Statistics & Match History (ELO, Leaderboard, PGN History) | Minor |   **1**    |
| **Gaming**    | Complete Web-Based Game (Rapid 2D Chess)                        | Major |   **2**    |
| **Gaming**    | Remote Players (Real-time 1v1 + Redis Reconnection Logic)       | Major |   **2**    |
| **Gaming**    | Multiplayer 3+ Players (_"3 vs. Bot: Battle for Humanity"_)     | Major |   **2**    |
| **Gaming**    | Tournament System (Rapid Brackets / Gauntlet)                   | Minor |   **1**    |
| **Gaming**    | Spectator Mode (Watch live 1v1 or 3vBot games)                  | Minor |   **1**    |
| **AI**        | AI Opponent (Custom Minimax + Alpha-Beta, 3 Difficulties)       | Major |   **2**    |
| **TOTAL**     | **Full Platform Potential**                                     |   —   | **21 pts** |

_(You can easily pick your favorite 16–18 points from this list and treat the rest as stretch goals!)_
