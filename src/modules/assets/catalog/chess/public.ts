/** What the scene needs to build a chess panel around the set (re-exported by the assets module). */
export { allReplays, hisTurn, isFlipped, latest, lessonOf, lessonStep, useChessStore, yourTurn, type Moment, type Promotion } from "./model/chess.store";
export { askForHint } from "./model/useOpponent";
export { CLOCKS, LEVELS, OPPONENT } from "./content/opponent";
export { LESSONS } from "./content/lessons";
export { FAMOUS_GAMES, OPENING_LESSONS, type Replay } from "./content/replays";
export { HILL, VARIANTS } from "./lib/variants";
export { BOARDS, PIECE_LOOKS, PRESETS, SHAPES, boardLook, pieceLook } from "./lib/looks";
export { parseSquare, squareName } from "./lib/notation";
export { inCheck, kingSquare, legalMoves, type Kind } from "./lib/rules";
export { SURFACE_Y } from "./lib/board";
export { clockText } from "./ui/ChessClock";
