import { useMemo, useReducer } from "react";
import { createInitialPieces, sameSquare, type ChessPiece, type PieceType, type Square } from "./board";
import { gameState, initialPosition, legalMoves, makeMove, positionKey, type GameState, type Kind, type Move, type Position } from "./rules";

/**
 * A real game of chess (see rules.ts): white moves first, only legal moves are allowed
 * (castling, en passant and promotion included), and the game ends by checkmate,
 * stalemate or a draw. The 3D pieces keep their own ids; this keeps them in step with
 * the rules engine's position.
 */
interface ChessState {
  position: Position;
  /** Position keys so far (threefold repetition). */
  history: string[];
  state: GameState;
  pieces: ChessPiece[];
  selectedId: string | null;
  moves: number;
  /** The piece moved / captured by the latest move (for hand animation). */
  lastMove: { moved: string; captured: string | null } | null;
  /** A pawn reached the last rank: waiting for the player to pick its new piece. */
  promoting: { from: number; to: number } | null;
}

type ChessAction =
  | { type: "select"; id: string }
  | { type: "deselect" }
  | { type: "moveTo"; square: Square }
  | { type: "promote"; kind: Exclude<Kind, "p" | "k"> }
  | { type: "reset" };

const index = (s: Square) => s.rank * 8 + s.file;
const toSquare = (i: number): Square => ({ file: i & 7, rank: i >> 3 });
const KIND_TO_TYPE: Record<Kind, PieceType> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const sideToColor = (side: ChessPiece["side"]) => (side === "white" ? "w" : "b");

const initialState = (): ChessState => {
  const position = initialPosition();
  const history = [positionKey(position)];
  return { position, history, state: gameState(position, history), pieces: createInitialPieces(), selectedId: null, moves: 0, lastMove: null, promoting: null };
};

/** Plays a legal move on both the rules position and the 3D pieces. */
function play(state: ChessState, move: Move): ChessState {
  const fromSq = toSquare(move.from);
  const mover = state.pieces.find((p) => sameSquare(p.square, fromSq))!;
  const victim = move.capturedAt !== undefined ? state.pieces.find((p) => sameSquare(p.square, toSquare(move.capturedAt!))) : undefined;
  const rook = move.castle ? state.pieces.find((p) => sameSquare(p.square, toSquare(move.castle!.rookFrom))) : undefined;
  const capturedSoFar = victim ? state.pieces.filter((p) => p.side === victim.side && !p.square).length : 0;
  const pieces = state.pieces.map((p) => {
    if (p.id === mover.id) return { ...p, square: toSquare(move.to), ...(move.promotion ? { type: KIND_TO_TYPE[move.promotion] } : {}) };
    if (victim && p.id === victim.id) return { ...p, square: null, capturedIndex: capturedSoFar };
    if (rook && p.id === rook.id) return { ...p, square: toSquare(move.castle!.rookTo) };
    return p;
  });
  const position = makeMove(state.position, move);
  const history = [...state.history, positionKey(position)];
  return {
    position,
    history,
    state: gameState(position, history),
    pieces,
    selectedId: null,
    moves: state.moves + 1,
    lastMove: { moved: mover.id, captured: victim?.id ?? null },
    promoting: null,
  };
}

function reducer(state: ChessState, action: ChessAction): ChessState {
  const over = state.state.status !== "playing";
  switch (action.type) {
    case "select": {
      const piece = state.pieces.find((p) => p.id === action.id);
      if (over || state.promoting || !piece?.square) return state;
      // Clicking an opponent's piece while one of yours is picked up = capture it.
      if (state.selectedId && sideToColor(piece.side) !== state.position.turn) return reducer(state, { type: "moveTo", square: piece.square });
      if (sideToColor(piece.side) !== state.position.turn) return state; // not your turn
      return { ...state, selectedId: state.selectedId === action.id ? null : action.id };
    }
    case "deselect":
      return { ...state, selectedId: null };
    case "reset":
      return initialState();
    case "promote": {
      if (!state.promoting) return state;
      const move = legalMoves(state.position).find((m) => m.from === state.promoting!.from && m.to === state.promoting!.to && m.promotion === action.kind);
      return move ? play(state, move) : { ...state, promoting: null };
    }
    case "moveTo": {
      const selected = state.pieces.find((p) => p.id === state.selectedId);
      if (over || !selected?.square) return { ...state, selectedId: null };
      const from = index(selected.square);
      const to = index(action.square);
      const candidates = legalMoves(state.position).filter((m) => m.from === from && m.to === to);
      if (!candidates.length) {
        // Not a legal move: pick up another of your own pieces instead, or put it down.
        const occupant = state.pieces.find((p) => sameSquare(p.square, action.square));
        if (occupant && occupant.side === selected.side) return { ...state, selectedId: occupant.id };
        return { ...state, selectedId: null };
      }
      if (candidates[0].promotion) return { ...state, promoting: { from, to } };
      return play(state, candidates[0]);
    }
  }
}

export function useChessGame() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const actions = useMemo(
    () => ({
      select: (id: string) => dispatch({ type: "select", id }),
      deselect: () => dispatch({ type: "deselect" }),
      moveTo: (square: Square) => dispatch({ type: "moveTo", square }),
      promote: (kind: Exclude<Kind, "p" | "k">) => dispatch({ type: "promote", kind }),
      reset: () => dispatch({ type: "reset" }),
    }),
    [],
  );
  // Where the picked-up piece may go (shown on the board), and the king in check.
  const selected = state.pieces.find((p) => p.id === state.selectedId);
  const targets: { square: Square; capture: boolean }[] = [];
  if (selected?.square) {
    const from = index(selected.square);
    const seen = new Set<number>();
    for (const m of legalMoves(state.position)) {
      if (m.from !== from || seen.has(m.to)) continue;
      seen.add(m.to);
      targets.push({ square: toSquare(m.to), capture: m.captured !== undefined });
    }
  }
  const inCheck = (state.state.status === "playing" && state.state.check) || state.state.status === "checkmate";
  const king = inCheck ? state.position.board.findIndex((p) => p?.kind === "k" && p.color === state.position.turn) : -1;
  const checkSquare = king >= 0 ? toSquare(king) : null;
  return { ...state, turn: state.position.turn, targets, checkSquare, ...actions };
}
