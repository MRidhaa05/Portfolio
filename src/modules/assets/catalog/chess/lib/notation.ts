import { gameState, inCheck, legalMoves, makeMove, type Color, type Kind, type Move, type Piece, type Position } from "./rules";

/** Writing moves and positions down: standard notation ("Nf3", "O-O", "exd6") and FEN. */
export const squareName = (sq: number) => `${"abcdefgh"[sq & 7]}${(sq >> 3) + 1}`;
export const parseSquare = (name: string) => name.charCodeAt(0) - 97 + (Number(name[1]) - 1) * 8;

/** A legal move in standard notation, with + or # where it belongs. */
export function toSan(pos: Position, move: Move): string {
  const after = makeMove(pos, move);
  const suffix = inCheck(after) ? (legalMoves(after).length ? "+" : "#") : "";
  if (move.castle) return (move.castle.side === "king" ? "O-O" : "O-O-O") + suffix;
  const takes = move.captured ? "x" : "";
  if (move.kind === "p") {
    return `${takes ? `${squareName(move.from)[0]}x` : ""}${squareName(move.to)}${move.promotion ? `=${move.promotion.toUpperCase()}` : ""}${suffix}`;
  }
  // Say which piece, if another of the same kind could go there too.
  const rivals = legalMoves(pos).filter((m) => m.kind === move.kind && m.to === move.to && m.from !== move.from);
  let which = "";
  if (rivals.length) {
    const name = squareName(move.from);
    if (rivals.every((m) => (m.from & 7) !== (move.from & 7))) which = name[0];
    else if (rivals.every((m) => m.from >> 3 !== move.from >> 3)) which = name[1];
    else which = name;
  }
  return `${move.kind.toUpperCase()}${which}${takes}${squareName(move.to)}${suffix}`;
}

const bare = (san: string) => san.replace(/[+#!?]/g, "");

/** The legal move a piece of notation stands for, or null. */
export function fromSan(pos: Position, san: string): Move | null {
  const wanted = bare(san);
  return legalMoves(pos).find((m) => bare(toSan(pos, m)) === wanted) ?? null;
}

/** Plays a list of moves in notation. Throws on one that isn't legal. */
export function playSan(start: Position, moves: string[]) {
  let position = start;
  return moves.map((san, i) => {
    const move = fromSan(position, san);
    if (!move) throw new Error(`Move ${i + 1} (${san}) is not legal after ${moves.slice(0, i).join(" ")}`);
    const before = position;
    position = makeMove(position, move);
    return { san, move, before, after: position };
  });
}

export function fromFen(fen: string): Position {
  const [rows, turn = "w", rights = "-", ep = "-", half = "0", full = "1"] = fen.split(" ");
  const board: (Piece | null)[] = Array(64).fill(null);
  rows.split("/").forEach((row, i) => {
    let file = 0;
    for (const c of row) {
      if (/\d/.test(c)) file += Number(c);
      else board[(7 - i) * 8 + file++] = { color: c === c.toLowerCase() ? "b" : "w", kind: c.toLowerCase() as Kind };
    }
  });
  const has = (c: string) => rights.includes(c);
  return {
    board,
    turn: turn as Color,
    castling: { K: has("K"), Q: has("Q"), k: has("k"), q: has("q") },
    ep: ep === "-" ? null : parseSquare(ep),
    halfmove: Number(half),
    fullmove: Number(full),
  };
}

export const isMate = (pos: Position) => gameState(pos, []).status === "checkmate";
