import type { Vec3 } from "@/shared/three";
import { other, type Color, type Kind, type Move, type Position } from "./rules";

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
/** Width of the border around the squares. */
export const FRAME = (0.7054 * BOARD_SCALE - BOARD) / 2;
/** Height of the playing surface (and the border) above the asset origin. */
export const SURFACE_Y = 0.0169 * BOARD_SCALE;

/** A piece on (or beside) the board. It keeps its id for the whole game, so it can glide from place to place. */
export interface ChessPiece {
  id: string;
  kind: Kind;
  color: Color;
  /** 0–63 (see rules.ts), or null once captured. */
  square: number | null;
  /** Order in which it was captured (for lining them up beside the board). */
  taken?: number;
}

/** The pieces of a position, with ids that match from one game to the next. */
export function piecesOf(position: Position): ChessPiece[] {
  const count: Record<string, number> = {};
  return position.board.flatMap((p, square) => {
    if (!p) return [];
    const group = p.color + p.kind;
    count[group] = (count[group] ?? 0) + 1;
    return [{ id: `${group}${count[group]}`, ...p, square }];
  });
}

/** The pieces after a move. */
export function movePieces(pieces: ChessPiece[], move: Move): ChessPiece[] {
  const taken = pieces.filter((p) => p.square === null && p.color === other(move.color)).length;
  return pieces.map((p) => {
    if (p.square === null) return p;
    if (p.square === move.from) return { ...p, square: move.to, kind: move.promotion ?? p.kind };
    if (p.square === move.capturedAt) return { ...p, square: null, taken };
    if (move.castle && p.square === move.castle.rookFrom) return { ...p, square: move.castle.rookTo };
    return p;
  });
}

/**
 * Where a square is on the table. The visitor sits on +Z and your character on -Z;
 * `flipped` turns the board so the visitor has Black.
 */
export function squareToLocal(square: number, flipped = false): Vec3 {
  const s = flipped ? -1 : 1;
  return [((square & 7) - 3.5) * SQUARE * s, SURFACE_Y, (3.5 - (square >> 3)) * SQUARE * s];
}

/** Inverse of `squareToLocal`; returns `null` when the point is off the board. */
export function localToSquare(x: number, z: number, flipped = false): number | null {
  const s = flipped ? -1 : 1;
  const file = Math.floor((x * s) / SQUARE + 4);
  const rank = Math.floor(4 - (z * s) / SQUARE);
  return file < 0 || file > 7 || rank < 0 || rank > 7 ? null : rank * 8 + file;
}

/**
 * Captured pieces stand on the border at the right hand of whoever took them, nearest
 * first, in two staggered columns so their bases never touch.
 */
export function capturedToLocal(byVisitor: boolean, index: number): Vec3 {
  const column = Math.floor(index / 8);
  const x = BOARD / 2 + 0.033 + column * 0.031;
  const z = 0.158 - (index % 8) * 0.045 - column * 0.0225;
  return byVisitor ? [x, SURFACE_Y, z] : [-x, SURFACE_Y, -z];
}
