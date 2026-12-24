import type { Color } from "./rules";

/** Boards and pieces are picked separately. Add one here and it shows up in the Looks tab. */
export type Surface = "wood" | "marble" | "stone" | "plain" | "glass" | "neon";

export interface BoardLook {
  id: string;
  name: string;
  /** How the squares are painted. `model` = the marble board that comes with the marble set. */
  surface: Surface | "model";
  light: string;
  dark: string;
  /** Second colour in each: grain, veins, speckles or glow. */
  lightVein: string;
  darkVein: string;
  frame: string;
  frameVein: string;
  /** Thin line around the squares, and the letters and numbers. */
  inlay: string;
  roughness: number;
  /** 0 = matt, 1 = lacquered. */
  gloss: number;
  metalness?: number;
}

export const BOARDS: BoardLook[] = [
  { id: "walnut", name: "Walnut & maple", surface: "wood", light: "#e6c998", dark: "#7a4a2c", lightVein: "#c39a60", darkVein: "#4a2a17", frame: "#55311d", frameVein: "#2c170c", inlay: "#d9b676", roughness: 0.42, gloss: 0.45 },
  { id: "ebony", name: "Ebony & boxwood", surface: "wood", light: "#f0dcae", dark: "#2a211d", lightVein: "#d2b47a", darkVein: "#0f0b09", frame: "#1d1613", frameVein: "#070504", inlay: "#c9a55c", roughness: 0.32, gloss: 0.7 },
  { id: "rosewood", name: "Rosewood", surface: "wood", light: "#e2b58a", dark: "#6b1f1c", lightVein: "#bd8557", darkVein: "#380c0c", frame: "#47110f", frameVein: "#220504", inlay: "#e8c48f", roughness: 0.35, gloss: 0.6 },
  { id: "marble", name: "Marble", surface: "model", light: "#efece6", dark: "#33363b", lightVein: "#b9b5ae", darkVein: "#8b9098", frame: "#2a2c30", frameVein: "#777c84", inlay: "#cfd3d8", roughness: 0.2, gloss: 0.9 },
  { id: "jade", name: "Jade & ivory", surface: "marble", light: "#f3efe2", dark: "#2f7a63", lightVein: "#d3ccb6", darkVein: "#8fd0b5", frame: "#1d4f41", frameVein: "#5fa88e", inlay: "#e6cf8f", roughness: 0.18, gloss: 0.95 },
  { id: "stone", name: "Slate & granite", surface: "stone", light: "#c4c2bd", dark: "#53585e", lightVein: "#8d8a85", darkVein: "#2f3338", frame: "#3c4045", frameVein: "#23262a", inlay: "#a9adb2", roughness: 0.85, gloss: 0 },
  { id: "vinyl", name: "Tournament vinyl", surface: "plain", light: "#f0efd8", dark: "#5f8a4c", lightVein: "#f0efd8", darkVein: "#5f8a4c", frame: "#f0efd8", frameVein: "#e0dfc6", inlay: "#20380f", roughness: 0.8, gloss: 0 },
  { id: "club", name: "Club blue", surface: "plain", light: "#e8edf3", dark: "#46719e", lightVein: "#e8edf3", darkVein: "#46719e", frame: "#2d4e73", frameVein: "#264464", inlay: "#e8edf3", roughness: 0.6, gloss: 0.2 },
  { id: "glass", name: "Frosted glass", surface: "glass", light: "#dff0f3", dark: "#5c8f9d", lightVein: "#ffffff", darkVein: "#a9d6e0", frame: "#9cc6d0", frameVein: "#e2f5f8", inlay: "#2c6373", roughness: 0.08, gloss: 1 },
  { id: "neon", name: "Midnight neon", surface: "neon", light: "#232a4d", dark: "#0b0e1f", lightVein: "#58e1ff", darkVein: "#ff4fd8", frame: "#070914", frameVein: "#58e1ff", inlay: "#58e1ff", roughness: 0.35, gloss: 0.5 },
  { id: "system", name: "System amber", surface: "plain", light: "#fbfbfc", dark: "#f2a22e", lightVein: "#e9e9ee", darkVein: "#e08300", frame: "#ececf0", frameVein: "#d9d9de", inlay: "#8a4a00", roughness: 0.3, gloss: 0.8 },
];

export interface PieceFinish {
  color: string;
  /** Wood grain painted over the shape. */
  grain?: string;
  roughness: number;
  gloss: number;
  metalness?: number;
  glow?: string;
}
export interface PieceLook {
  id: string;
  name: string;
  /** `null` = the marble the carved set was modelled in. */
  finish: Record<Color, PieceFinish> | null;
}

export const PIECE_LOOKS: PieceLook[] = [
  { id: "natural", name: "Boxwood & ebony", finish: { w: { color: "#e8c88f", grain: "#c0935a", roughness: 0.42, gloss: 0.5 }, b: { color: "#2b211d", grain: "#120c0a", roughness: 0.36, gloss: 0.6 } } },
  { id: "classic", name: "Ivory & black", finish: { w: { color: "#f3eee2", roughness: 0.4, gloss: 0.5 }, b: { color: "#1c1c20", roughness: 0.36, gloss: 0.6 } } },
  { id: "rosewood", name: "Maple & rosewood", finish: { w: { color: "#efd9b0", grain: "#cda873", roughness: 0.42, gloss: 0.5 }, b: { color: "#7a2a20", grain: "#451310", roughness: 0.36, gloss: 0.6 } } },
  { id: "marble", name: "Marble", finish: null },
  { id: "metal", name: "Gold & gunmetal", finish: { w: { color: "#e3b65a", roughness: 0.28, gloss: 0.3, metalness: 0.9 }, b: { color: "#4a5059", roughness: 0.32, gloss: 0.3, metalness: 0.9 } } },
  { id: "jade", name: "Ivory & jade", finish: { w: { color: "#f5f0e0", roughness: 0.25, gloss: 0.9 }, b: { color: "#1f6e57", roughness: 0.22, gloss: 0.9 } } },
  { id: "neon", name: "Neon", finish: { w: { color: "#bff4ff", roughness: 0.3, gloss: 0.6, glow: "#1fa9cf" }, b: { color: "#5a1a55", roughness: 0.3, gloss: 0.6, glow: "#b01a90" } } },
  { id: "system", name: "Pearl & amber", finish: { w: { color: "#ffffff", roughness: 0.25, gloss: 0.9 }, b: { color: "#e88a00", roughness: 0.3, gloss: 0.8 } } },
];

export const SHAPES = [
  { id: "heirloom", name: "Heirloom" },
  { id: "club", name: "Staunton" },
  { id: "carved", name: "Carved" },
  { id: "modern", name: "Modern" },
] as const;
export type ShapeId = (typeof SHAPES)[number]["id"];
/** Shapes made in code (the others are models). */
export type MadeShape = "club" | "modern";

export interface Looks {
  board: string;
  pieces: string;
  shape: ShapeId;
  coordinates: boolean;
}
export const DEFAULT_LOOKS: Looks = { board: "walnut", pieces: "natural", shape: "heirloom", coordinates: true };

/** Ones that go well together, for a single tap. */
export const PRESETS: { name: string; looks: Pick<Looks, "board" | "pieces" | "shape"> }[] = [
  { name: "Club night", looks: { board: "walnut", pieces: "natural", shape: "heirloom" } },
  { name: "Grandmaster", looks: { board: "ebony", pieces: "rosewood", shape: "heirloom" } },
  { name: "Palace", looks: { board: "marble", pieces: "marble", shape: "carved" } },
  { name: "Tournament", looks: { board: "vinyl", pieces: "classic", shape: "club" } },
  { name: "Emperor", looks: { board: "jade", pieces: "jade", shape: "carved" } },
  { name: "Cathedral", looks: { board: "marble", pieces: "marble", shape: "heirloom" } },
  { name: "Library", looks: { board: "rosewood", pieces: "classic", shape: "heirloom" } },
  { name: "Club blue", looks: { board: "club", pieces: "classic", shape: "club" } },
  { name: "Studio", looks: { board: "stone", pieces: "metal", shape: "modern" } },
  { name: "Ice", looks: { board: "glass", pieces: "classic", shape: "modern" } },
  { name: "Midnight", looks: { board: "neon", pieces: "neon", shape: "modern" } },
  { name: "System", looks: { board: "system", pieces: "system", shape: "club" } },
];

export const boardLook = (id: string) => BOARDS.find((b) => b.id === id) ?? BOARDS[0];
export const pieceLook = (id: string) => PIECE_LOOKS.find((p) => p.id === id) ?? PIECE_LOOKS[0];
