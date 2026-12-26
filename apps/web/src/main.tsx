import { DEFAULT_POSITION } from "chess.js";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { Chessboard } from "./chess/Chessboard.tsx";
import type { BoardOrientation } from "./chess/board.ts";
import "./index.css";

function ChessboardPreview() {
  const [orientation, setOrientation] = useState<BoardOrientation>("white");

  function flipBoard() {
    setOrientation((current) => (current === "white" ? "black" : "white"));
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 py-8">
      <Chessboard fen={DEFAULT_POSITION} orientation={orientation} />
      <button
        type="button"
        onClick={flipBoard}
        className="rounded border border-slate-400 px-4 py-2 hover:bg-slate-500/10"
      >
        Flip board
      </button>
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

const previewBoard = import.meta.env.DEV && new URLSearchParams(location.search).has("chessboard");

createRoot(root).render(<StrictMode>{previewBoard ? <ChessboardPreview /> : <App />}</StrictMode>);
