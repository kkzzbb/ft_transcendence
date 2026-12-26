import { DEFAULT_POSITION } from "chess.js";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { Chessboard } from "./chess/Chessboard.tsx";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

const previewBoard = import.meta.env.DEV && new URLSearchParams(location.search).has("chessboard");

createRoot(root).render(
  <StrictMode>
    {previewBoard ? (
      <main className="mx-auto flex max-w-4xl justify-center px-4 py-8">
        <Chessboard fen={DEFAULT_POSITION} />
      </main>
    ) : (
      <App />
    )}
  </StrictMode>,
);
