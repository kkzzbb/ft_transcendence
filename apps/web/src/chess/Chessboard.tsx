import { boardSquares, isLightSquare } from "./board.ts";

export function Chessboard() {
  return (
    <div
      role="img"
      aria-label="Empty chessboard with White at the bottom"
      className="grid aspect-square w-full max-w-xl grid-cols-8 grid-rows-8"
    >
      {boardSquares().map((square) => {
        const [file, rank] = square;
        const showRankLabel = file === "a";
        const showFileLabel = rank === "1";
        const squareColors = isLightSquare(square)
          ? "bg-amber-100 text-emerald-950"
          : "bg-emerald-800 text-white";

        return (
          <div key={square} className={`relative text-xs font-semibold ${squareColors}`}>
            {showRankLabel && <span className="absolute top-0.5 left-1">{rank}</span>}
            {showFileLabel && <span className="absolute right-1 bottom-0.5">{file}</span>}
          </div>
        );
      })}
    </div>
  );
}
