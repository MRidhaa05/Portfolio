import type { Side } from "./board";

/** How a side's pieces are finished. With `wood`, `color` is the wood and a grain texture is painted over the carving. */
export interface PieceFinish {
  color: string;
  roughness: number;
  wood?: { grain: string; seed: number };
}

/** A board drawn in code (same size as the marble one, so pieces line up the same). */
export interface BoardFinish {
  light: string;
  dark: string;
  /** Wood grain colours; leave out for a plain (vinyl-like) board. */
  lightGrain?: string;
  darkGrain?: string;
  frame: string;
  frameGrain?: string;
  roughness: number;
}

export interface ChessTheme {
  id: ChessThemeId;
  label: string;
  /** `null` = the model's own marble textures. */
  pieces: Record<Side, PieceFinish> | null;
  board: BoardFinish | null;
}

export type ChessThemeId = "classic" | "wood" | "tournament" | "marble";

export const CHESS_THEMES: ChessTheme[] = [
  {
    id: "classic",
    label: "Classic",
    pieces: {
      white: { color: "#f4f1ea", roughness: 0.55 },
      black: { color: "#1b1b1d", roughness: 0.5 },
    },
    board: {
      light: "#e7d6bb",
      dark: "#6b4a33",
      lightGrain: "#b99870",
      darkGrain: "#3c281b",
      frame: "#4a3223",
      frameGrain: "#24170f",
      roughness: 0.4,
    },
  },
  {
    id: "wood",
    label: "Wooden",
    pieces: {
      white: { color: "#e9cf9f", roughness: 0.7, wood: { grain: "#c49a5e", seed: 41 } },
      black: { color: "#6a2f1c", roughness: 0.65, wood: { grain: "#3a1a10", seed: 43 } },
    },
    board: {
      light: "#d9b98c",
      dark: "#7a3f24",
      lightGrain: "#b48a57",
      darkGrain: "#4d2414",
      frame: "#5a2c1a",
      frameGrain: "#2e140b",
      roughness: 0.45,
    },
  },
  {
    id: "tournament",
    label: "Tournament",
    pieces: {
      white: { color: "#efe6d2", roughness: 0.6 },
      black: { color: "#232323", roughness: 0.6 },
    },
    board: { light: "#eeeed2", dark: "#769656", frame: "#f3f3ea", roughness: 0.7 },
  },
  { id: "marble", label: "Marble", pieces: null, board: null },
];

export const themeById = (id: ChessThemeId) => CHESS_THEMES.find((t) => t.id === id)!;
