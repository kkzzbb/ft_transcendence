# Step 6: Web app and game protocol

## What

| Path                     | Purpose                                              |
| ------------------------ | ---------------------------------------------------- |
| `apps/web`               | The browser app: React, Vite, Tailwind CSS           |
| `packages/game-protocol` | Zod schemas for the game server's WebSocket messages |

The page shows a badge with the API and database health and a temporary view of the live chess
state. A chessboard showing the starting position is available in the development preview.

| File                    | Purpose                                                      |
| ----------------------- | ------------------------------------------------------------ |
| `vite.config.ts`        | Plugins, plus the dev proxy for `/api` and `/game`           |
| `src/api.ts`            | `fetchHealth()`, checked with `@transcendence/api-schemas`   |
| `src/HealthBadge.tsx`   | The health badge                                             |
| `src/game/useGame.ts`   | Opens the WebSocket, parses every message, exposes the state |
| `src/game/GameView.tsx` | Displays the live chess state                                |
| `src/game/gameUrl.ts`   | `ws://` or `wss://` + the page's host + `/game`              |

## How

- **Same origin for everything.** The browser only ever talks to the host that served the page:
  `/api/...` for the API and `/game` for the game server. In development Vite forwards those paths
  to `localhost:3000` and `localhost:4000`; in Docker nginx does the same (step 7). No URLs or ports
  are hard-coded in the browser code.
- **Every message from a server is parsed.** `fetchHealth` parses with `healthResponseSchema`;
  `useGame` parses each WebSocket message with `parseServerMessage` and the game state with
  `chessStateSchema`. A message that doesn't match is dropped instead of crashing a component.
- **`packages/game-protocol`** is imported by both the web app and the game server, so a change
  to the protocol or to a game's `state`/`input` schema is type-checked on both sides at once.
- **Tailwind CSS v4** is loaded by its Vite plugin; `src/index.css` is a single
  `@import "tailwindcss"`.
- `src/chess/board.ts` uses chess.js to turn a FEN position into pieces keyed by square. Keeping
  the conversion in a plain function lets us test it without React or a running server.
- `tsconfig.json` switches to `"moduleResolution": "Bundler"` and adds the DOM types, because Vite,
  not Node, resolves the imports here.

Run everything for development, each in its own terminal:

```bash
pnpm --filter @transcendence/api dev
```

```bash
pnpm --filter @transcendence/game dev
```

```bash
pnpm --filter @transcendence/web dev
```

Then open <http://localhost:5173>. Open a second tab to see two players.

To preview the chessboard with the starting pieces, run only the web command and open
<http://localhost:5173/?chessboard>. The preview uses Vite's development mode and runs without the
API or game server. Use **Flip board** to switch between White's and Black's views of the same
position. The regular URL opens the live chess state view.

Production build (what Docker serves):

```bash
pnpm --filter @transcendence/web build
```

## Why

- **React + Vite** is the most common setup, so documentation and help are easy to find, and
  Vite's dev server reloads instantly.
- **Tailwind** keeps styles next to the markup and gives us a consistent spacing and colour scale
  without writing CSS files.
- **The browser does not trust the servers either.** The subject requires validation on both
  sides; parsing every response with the shared schemas gives us that and catches a mismatch
  between front end and back end the moment it happens.
- **One origin** means no CORS configuration, cookies work without extra flags, and the same build
  runs in development and behind nginx.
- **Logic out of components.** Board helpers and URL building are plain functions with tests;
  components wire them to React.
