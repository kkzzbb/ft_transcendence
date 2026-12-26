import { DEFAULT_POSITION } from "chess.js";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Chessboard } from "./Chessboard.tsx";

describe("Chessboard", () => {
  it("renders the opening pieces with their square names", () => {
    const markup = renderToStaticMarkup(createElement(Chessboard, { fen: DEFAULT_POSITION }));

    expect(markup).toContain('aria-label="Black queen on d8"');
    expect(markup).toContain('aria-label="White king on e1"');
    expect(markup).toContain('aria-label="White pawn on e2"');
    expect(markup).not.toContain('on e4"');
  });

  it("shows an unavailable position when the FEN cannot be parsed", () => {
    const markup = renderToStaticMarkup(createElement(Chessboard, { fen: "invalid FEN" }));

    expect(markup).toContain("Chess position unavailable.");
  });
});
