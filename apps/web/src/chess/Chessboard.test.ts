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

  it("shows Black at the bottom while keeping the pieces on their original squares", () => {
    const markup = renderToStaticMarkup(
      createElement(Chessboard, { fen: DEFAULT_POSITION, orientation: "black" }),
    );
    const pieces = [...markup.matchAll(/aria-label="([^"]+ on [a-h][1-8])"/g)];

    expect(markup).toContain('aria-label="Chessboard with Black at the bottom"');
    expect(pieces[0]?.[1]).toBe("White rook on h1");
    expect(pieces.at(-1)?.[1]).toBe("Black rook on a8");
  });

  it("shows an unavailable position when the FEN cannot be parsed", () => {
    const markup = renderToStaticMarkup(createElement(Chessboard, { fen: "invalid FEN" }));

    expect(markup).toContain("Chess position unavailable.");
  });
});
