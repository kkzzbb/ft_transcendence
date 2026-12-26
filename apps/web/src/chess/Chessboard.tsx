import { boardSquares, isLightSquare, piecesFromFen } from "./board.ts";

const pieceAppearance = {
  p: { name: "pawn", w: "♙", b: "♟︎" },
  n: { name: "knight", w: "♘", b: "♞" },
  b: { name: "bishop", w: "♗", b: "♝" },
  r: { name: "rook", w: "♖", b: "♜" },
  q: { name: "queen", w: "♕", b: "♛" },
  k: { name: "king", w: "♔", b: "♚" },
};

export function Chessboard({ fen }: { fen: string }) {
  const pieces = piecesFromFen(fen);
  if (!pieces) {
    return <p role="status">Chess position unavailable.</p>;
  }

  return (
    <div
      role="group"
      aria-label="Chessboard with White at the bottom"
      className="@container grid aspect-square w-full max-w-xl grid-cols-8 grid-rows-8"
    >
      {boardSquares().map((square) => {
        const [file, rank] = square;
        const piece = pieces.get(square);
        const showRankLabel = file === "a";
        const showFileLabel = rank === "1";
        const squareColors = isLightSquare(square)
          ? "bg-amber-50 text-blue-950"
          : "bg-cyan-900 text-white";

        return (
          <div
            key={square}
            className={`relative grid place-items-center text-xs font-semibold ${squareColors}`}
          >
            {piece && (
              <span
                role="img"
                aria-label={`${piece.color === "w" ? "White" : "Black"} ${pieceAppearance[piece.type].name} on ${square}`}
                className="text-[8cqw] leading-none font-normal text-slate-950 drop-shadow-[0_0_1px_white]"
              >
                {pieceAppearance[piece.type][piece.color]}
              </span>
            )}
            {showRankLabel && <span className="absolute top-0.5 left-1">{rank}</span>}
            {showFileLabel && <span className="absolute right-1 bottom-0.5">{file}</span>}
          </div>
        );
      })}
    </div>
  );
}
