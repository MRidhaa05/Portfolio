/**
 * The full rules of chess (FIDE), with no dependencies: legal move generation for
 * every piece (rooks along ranks and files, bishops diagonally, queens both, knights
 * jump, kings one step, pawns forward with captures on the diagonal), castling (king
 * and rook unmoved, empty squares between, king not in check and not passing through
 * or landing on an attacked square), en passant (only on the very next move), pawn
 * promotion (queen, rook, bishop or knight), no move may leave your own king in check,
 * and the game ends by checkmate, stalemate, insufficient material, the fifty-move rule
 * or threefold repetition.
 *
 * Squares are numbered 0–63: index = rank × 8 + file (a1 = 0, h1 = 7, a8 = 56).
 */

export type Color = "w" | "b";
export type Kind = "p" | "n" | "b" | "r" | "q" | "k";
export interface Piece {
  color: Color;
  kind: Kind;
}

export interface Position {
  board: (Piece | null)[];
  turn: Color;
  /** Castling rights: white king-side, white queen-side, black king-side, black queen-side. */
  castling: { K: boolean; Q: boolean; k: boolean; q: boolean };
  /** Square a pawn can be captured on en passant (the square it skipped), or null. */
  ep: number | null;
  /** Half-moves since the last capture or pawn move (fifty-move rule). */
  halfmove: number;
  fullmove: number;
}

export interface Move {
  from: number;
  to: number;
  kind: Kind;
  color: Color;
  /** Captured piece and where it stood (differs from `to` for en passant). */
  captured?: Kind;
  capturedAt?: number;
  promotion?: Exclude<Kind, "p" | "k">;
  enPassant?: boolean;
  /** Castling: the rook's move too. */
  castle?: { rookFrom: number; rookTo: number; side: "king" | "queen" };
}

export type GameState =
  | { status: "playing"; check: boolean }
  | { status: "checkmate"; winner: Color }
  | { status: "stalemate" }
  | { status: "draw"; reason: "insufficient material" | "fifty-move rule" | "threefold repetition" };

const file = (sq: number) => sq & 7;
const rank = (sq: number) => sq >> 3;
const at = (f: number, r: number) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1);
export const other = (c: Color): Color => (c === "w" ? "b" : "w");

const KNIGHT: [number, number][] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KING: [number, number][] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const ROOK_DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP_DIRS: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

export function initialPosition(): Position {
  const board: (Piece | null)[] = Array(64).fill(null);
  const back: Kind[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  for (let f = 0; f < 8; f++) {
    board[f] = { color: "w", kind: back[f] };
    board[8 + f] = { color: "w", kind: "p" };
    board[48 + f] = { color: "b", kind: "p" };
    board[56 + f] = { color: "b", kind: back[f] };
  }
  return { board, turn: "w", castling: { K: true, Q: true, k: true, q: true }, ep: null, halfmove: 0, fullmove: 1 };
}

/** Is square `sq` attacked by any piece of colour `by`? */
export function isAttacked(pos: Position, sq: number, by: Color): boolean {
  const f = file(sq);
  const r = rank(sq);
  const b = pos.board;
  // Pawns attack diagonally forward (from their side's point of view).
  const pawnRank = by === "w" ? r - 1 : r + 1;
  for (const df of [-1, 1]) {
    const s = at(f + df, pawnRank);
    if (s >= 0 && b[s]?.color === by && b[s]!.kind === "p") return true;
  }
  for (const [df, dr] of KNIGHT) {
    const s = at(f + df, r + dr);
    if (s >= 0 && b[s]?.color === by && b[s]!.kind === "n") return true;
  }
  for (const [df, dr] of KING) {
    const s = at(f + df, r + dr);
    if (s >= 0 && b[s]?.color === by && b[s]!.kind === "k") return true;
  }
  // Sliding pieces: rook/queen along ranks and files, bishop/queen on diagonals.
  for (const [dirs, kinds] of [[ROOK_DIRS, "rq"], [BISHOP_DIRS, "bq"]] as const) {
    for (const [df, dr] of dirs) {
      let s = at(f + df, r + dr);
      let step = 1;
      while (s >= 0) {
        const p = b[s];
        if (p) {
          if (p.color === by && kinds.includes(p.kind)) return true;
          break;
        }
        step++;
        s = at(f + df * step, r + dr * step);
      }
    }
  }
  return false;
}

export function kingSquare(pos: Position, color: Color) {
  return pos.board.findIndex((p) => p?.color === color && p.kind === "k");
}

export function inCheck(pos: Position, color: Color = pos.turn) {
  const k = kingSquare(pos, color);
  return k >= 0 && isAttacked(pos, k, other(color));
}

/** Moves that follow how each piece moves, before checking king safety. */
function pseudoMoves(pos: Position): Move[] {
  const moves: Move[] = [];
  const { board, turn } = pos;
  const add = (from: number, to: number, extra: Partial<Move> = {}) => {
    const piece = board[from]!;
    const target = board[to];
    moves.push({ from, to, kind: piece.kind, color: turn, ...(target ? { captured: target.kind, capturedAt: to } : {}), ...extra });
  };
  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || piece.color !== turn) continue;
    const f = file(from);
    const r = rank(from);
    if (piece.kind === "p") {
      const dir = turn === "w" ? 1 : -1;
      const startRank = turn === "w" ? 1 : 6;
      const lastRank = turn === "w" ? 7 : 0;
      const pushOrPromote = (to: number, extra: Partial<Move> = {}) => {
        if (rank(to) === lastRank) for (const promotion of ["q", "r", "b", "n"] as const) add(from, to, { ...extra, promotion });
        else add(from, to, extra);
      };
      const one = at(f, r + dir);
      if (one >= 0 && !board[one]) {
        pushOrPromote(one);
        const two = at(f, r + 2 * dir);
        if (r === startRank && !board[two]) add(from, two);
      }
      for (const df of [-1, 1]) {
        const to = at(f + df, r + dir);
        if (to < 0) continue;
        if (board[to] && board[to]!.color !== turn) pushOrPromote(to);
        else if (to === pos.ep) {
          const capturedAt = at(f + df, r);
          add(from, to, { enPassant: true, captured: "p", capturedAt });
        }
      }
    } else if (piece.kind === "n" || piece.kind === "k") {
      for (const [df, dr] of piece.kind === "n" ? KNIGHT : KING) {
        const to = at(f + df, r + dr);
        if (to >= 0 && board[to]?.color !== turn) add(from, to);
      }
      if (piece.kind === "k") {
        // Castling: rights still held, squares between empty, king not in (or moving
        // through, or into) check. The landing square is checked with the rest below.
        const home = turn === "w" ? 4 : 60;
        const enemy = other(turn);
        if (from === home && !isAttacked(pos, home, enemy)) {
          const kingSide = turn === "w" ? pos.castling.K : pos.castling.k;
          const queenSide = turn === "w" ? pos.castling.Q : pos.castling.q;
          if (kingSide && !board[home + 1] && !board[home + 2] && board[home + 3]?.kind === "r" && board[home + 3]!.color === turn && !isAttacked(pos, home + 1, enemy)) {
            add(from, home + 2, { castle: { rookFrom: home + 3, rookTo: home + 1, side: "king" } });
          }
          if (queenSide && !board[home - 1] && !board[home - 2] && !board[home - 3] && board[home - 4]?.kind === "r" && board[home - 4]!.color === turn && !isAttacked(pos, home - 1, enemy)) {
            add(from, home - 2, { castle: { rookFrom: home - 4, rookTo: home - 1, side: "queen" } });
          }
        }
      }
    } else {
      const dirs = piece.kind === "r" ? ROOK_DIRS : piece.kind === "b" ? BISHOP_DIRS : [...ROOK_DIRS, ...BISHOP_DIRS];
      for (const [df, dr] of dirs) {
        for (let step = 1; ; step++) {
          const to = at(f + df * step, r + dr * step);
          if (to < 0) break;
          if (board[to]) {
            if (board[to]!.color !== turn) add(from, to);
            break;
          }
          add(from, to);
        }
      }
    }
  }
  return moves;
}

/** Plays a move (assumed legal) and returns the new position. */
export function makeMove(pos: Position, m: Move): Position {
  const board = pos.board.slice();
  const piece = board[m.from]!;
  if (m.capturedAt !== undefined) board[m.capturedAt] = null;
  board[m.from] = null;
  board[m.to] = m.promotion ? { color: piece.color, kind: m.promotion } : piece;
  if (m.castle) {
    board[m.castle.rookTo] = board[m.castle.rookFrom];
    board[m.castle.rookFrom] = null;
  }
  const castling = { ...pos.castling };
  // Moving the king loses both rights; moving a rook, or having it captured on its
  // starting square, loses that side's right.
  const touch = (sq: number) => {
    if (sq === 4) castling.K = castling.Q = false;
    if (sq === 60) castling.k = castling.q = false;
    if (sq === 0) castling.Q = false;
    if (sq === 7) castling.K = false;
    if (sq === 56) castling.q = false;
    if (sq === 63) castling.k = false;
  };
  touch(m.from);
  touch(m.to);
  const double = piece.kind === "p" && Math.abs(m.to - m.from) === 16;
  return {
    board,
    turn: other(pos.turn),
    castling,
    ep: double ? (m.from + m.to) / 2 : null,
    halfmove: piece.kind === "p" || m.captured ? 0 : pos.halfmove + 1,
    fullmove: pos.turn === "b" ? pos.fullmove + 1 : pos.fullmove,
  };
}

/** All legal moves: those that don't leave your own king in check. */
export function legalMoves(pos: Position): Move[] {
  return pseudoMoves(pos).filter((m) => !inCheck(makeMove(pos, m), pos.turn));
}

/** Key for repetition: same pieces on the same squares, same side to move, same rights. */
export function positionKey(pos: Position) {
  const pieces = pos.board.map((p) => (p ? (p.color === "w" ? p.kind.toUpperCase() : p.kind) : ".")).join("");
  const c = pos.castling;
  // En passant only counts if a capture is actually possible.
  const epCounts = pos.ep !== null && legalMoves(pos).some((m) => m.enPassant);
  return `${pieces} ${pos.turn} ${c.K ? "K" : ""}${c.Q ? "Q" : ""}${c.k ? "k" : ""}${c.q ? "q" : ""} ${epCounts ? pos.ep : "-"}`;
}

function insufficientMaterial(pos: Position) {
  const rest = pos.board.flatMap((p, sq) => (p && p.kind !== "k" ? [{ ...p, sq }] : []));
  if (rest.length === 0) return true; // king vs king
  if (rest.length === 1 && (rest[0].kind === "b" || rest[0].kind === "n")) return true; // K+minor vs K
  // Only bishops left, all on the same colour of square.
  if (rest.every((p) => p.kind === "b")) {
    const shade = (sq: number) => (file(sq) + rank(sq)) % 2;
    return rest.every((p) => shade(p.sq) === shade(rest[0].sq));
  }
  return false;
}

/** Where the game stands. `history` = position keys of every position so far (incl. this one). */
export function gameState(pos: Position, history: string[]): GameState {
  const moves = legalMoves(pos);
  const check = inCheck(pos);
  if (moves.length === 0) return check ? { status: "checkmate", winner: other(pos.turn) } : { status: "stalemate" };
  if (insufficientMaterial(pos)) return { status: "draw", reason: "insufficient material" };
  if (pos.halfmove >= 100) return { status: "draw", reason: "fifty-move rule" };
  const key = history[history.length - 1];
  if (key && history.filter((k) => k === key).length >= 3) return { status: "draw", reason: "threefold repetition" };
  return { status: "playing", check };
}
