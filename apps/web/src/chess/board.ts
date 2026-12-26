import { Chess, type Piece } from "chess.js";

//const: files identifier may not be reassigned
// as const: makes array read only and preserves literal element types
// so File can only be a, b ... h and Rank can only be 8, 7 ... 1
const files = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const ranksTopToBottom = ["8", "7", "6", "5", "4", "3", "2", "1"] as const;

type File = (typeof files)[number];
type Rank = (typeof ranksTopToBottom)[number];
export type Square = `${File}${Rank}`;
export type BoardOrientation = "white" | "black";

/** Squares in display order for the side sitting at the bottom. */
export function boardSquares(orientation: BoardOrientation = "white"): Square[] {
  const squares: Square[] = [];

  for (const rank of ranksTopToBottom) {
    for (const file of files) {
      squares.push(`${file}${rank}`);
    }
  }

  if (orientation === "black") {
    squares.reverse();
  }

  return squares;
}

export function isLightSquare(square: Square): boolean {
  const [file, rank] = square;
  const fileIndex = files.findIndex((candidate) => candidate === file);
  // a1 is dark (0 + 1 is odd). A step along either axis switches the parity.
  return (fileIndex + Number(rank)) % 2 === 0;
}

/** Index occupied squares by coordinate. An invalid position has no map. */
export function piecesFromFen(fen: string): ReadonlyMap<Square, Piece> | undefined {
  let position: Chess;
  try {
    position = new Chess(fen);
  } catch {
    return undefined;
  }

  const pieces = new Map<Square, Piece>();
  for (const square of boardSquares()) {
    const piece = position.get(square);
    if (piece) pieces.set(square, piece);
  }
  return pieces;
}
