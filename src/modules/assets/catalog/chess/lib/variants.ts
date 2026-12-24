import { gameState, inCheck, kingSquare, other, type Color, type GameState, type Position } from "./rules";

/** Kinds of game. They all follow the normal rules; two add another way to win. */
export const VARIANTS = [
  { id: "standard", name: "Standard", goal: "Checkmate the king." },
  { id: "hill", name: "King of the Hill", goal: "Checkmate, or walk your king onto one of the four centre squares." },
  { id: "threeCheck", name: "Three-check", goal: "Checkmate, or give check three times." },
] as const;
export type VariantId = (typeof VARIANTS)[number]["id"];

/** d4, e4, d5, e5. */
export const HILL = [27, 28, 35, 36];
export type Checks = Record<Color, number>;

export type Outcome =
  | { over: false; check: boolean }
  | { over: true; winner: Color | null; reason: string };

/** Checks given so far, after a move that led to `pos`. */
export const countCheck = (pos: Position, before: Checks): Checks =>
  inCheck(pos) ? { ...before, [other(pos.turn)]: before[other(pos.turn)] + 1 } : before;

const DRAWS: Record<Extract<GameState, { status: "draw" }>["reason"], string> = {
  "insufficient material": "not enough pieces left to give mate",
  "fifty-move rule": "fifty moves without a capture or a pawn move",
  "threefold repetition": "the same position three times",
};

/** Where the game stands. `history` = position keys so far, this one included. */
export function outcome(pos: Position, history: string[], variant: VariantId, checks: Checks): Outcome {
  const mover = other(pos.turn);
  if (variant === "hill" && HILL.includes(kingSquare(pos, mover))) return { over: true, winner: mover, reason: "king on the hill" };
  if (variant === "threeCheck" && checks[mover] >= 3) return { over: true, winner: mover, reason: "third check" };
  const state = gameState(pos, history);
  if (state.status === "playing") return { over: false, check: state.check };
  if (state.status === "checkmate") return { over: true, winner: state.winner, reason: "checkmate" };
  if (state.status === "stalemate") return { over: true, winner: null, reason: "stalemate" };
  // A bare king can still reach the hill.
  if (variant === "hill" && state.reason === "insufficient material") return { over: false, check: inCheck(pos) };
  return { over: true, winner: null, reason: DRAWS[state.reason] };
}
