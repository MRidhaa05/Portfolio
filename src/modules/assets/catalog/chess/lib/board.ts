import type { Vec3 } from "@/shared/three";

/** All chess measurements in metres. */
export const SQUARE = 0.05;
export const BOARD = SQUARE * 8;

/**
 * The marble set (chess-set.glb) is modelled with 6.25 cm squares; it is shrunk so
 * its squares match `SQUARE`. Its pieces are shrunk a little more, closer to
 * tournament proportions (king ≈ 2 squares tall, bases ≈ 3/4 of a square).
 */
export const MODEL_SQUARE = 0.0625;
export const BOARD_SCALE = SQUARE / MODEL_SQUARE;
export const PIECE_SCALE = 0.7;
/** Width of the marble border around the squares. */
export const FRAME = (0.7054 * BOARD_SCALE - BOARD) / 2;
/** Height of the playing surface (and the border) above the asset origin. */
export const SURFACE_Y = 0.0169 * BOARD_SCALE;

export type Side = "white" | "black";
export type PieceType = "pawn" | "rook" | "knight" | "bishop" | "queen" | "king";

/** `file` a–h → 0–7, `rank` 1–8 → 0–7. */
export interface Square {
  file: number;
  rank: number;
}

export interface ChessPiece {
  id: string;
  type: PieceType;
  side: Side;
  /** File the piece started on (used to turn the knights to face the centre). */
  homeFile: number;
  /** `null` once captured. */
  square: Square | null;
  /** Order in which it was captured (for laying it beside the board). */
  capturedIndex?: number;
}

const BACK_RANK: PieceType[] = ["rook", "knight", "bishop", "queen", "king", "bishop", "knight", "rook"];

export function createInitialPieces(): ChessPiece[] {
  const pieces: ChessPiece[] = [];
  for (const side of ["white", "black"] as const) {
    const backRank = side === "white" ? 0 : 7;
    const pawnRank = side === "white" ? 1 : 6;
    BACK_RANK.forEach((type, file) => {
      pieces.push({ id: `${side}-${type}-${file}`, type, side, homeFile: file, square: { file, rank: backRank } });
      pieces.push({ id: `${side}-pawn-${file}`, type: "pawn", side, homeFile: file, square: { file, rank: pawnRank } });
    });
  }
  return pieces;
}

export const sameSquare = (a: Square | null, b: Square | null) =>
  !!a && !!b && a.file === b.file && a.rank === b.rank;

/** White sits on +z, rank 1 nearest the viewer; files run along +x. */
export function squareToLocal({ file, rank }: Square): Vec3 {
  return [(file - 3.5) * SQUARE, SURFACE_Y, (3.5 - rank) * SQUARE];
}

/** Inverse of `squareToLocal`; returns `null` when the point is off the board. */
export function localToSquare(x: number, z: number): Square | null {
  const file = Math.floor(x / SQUARE + 4);
  const rank = Math.floor(4 - z / SQUARE);
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return { file, rank };
}

/**
 * Captured pieces stand on the marble border, on their opponent's side, in two
 * staggered columns so their bases never touch.
 */
export function capturedToLocal(side: Side, index: number): Vec3 {
  const column = Math.floor(index / 8);
  const row = index % 8;
  const x = BOARD / 2 + 0.025 + column * 0.034;
  const z = (row - 3.5) * 0.045 + column * 0.0225;
  return side === "white" ? [-x, SURFACE_Y, -z] : [x, SURFACE_Y, z];
}
