/**
 * What the wardrobe can put on your avatar. Every piece is one of your VRoid model's own
 * garments, repainted: a design (drawn in lib/designs.ts), a main colour and a second one.
 */
export const DESIGNS = {
  top: [
    { id: "plain", name: "Plain" },
    { id: "stripes", name: "Breton" },
    { id: "band", name: "Chest band" },
    { id: "block", name: "Colour block" },
    { id: "raglan", name: "Raglan" },
    { id: "wave", name: "Wave print" },
    { id: "jersey", name: "Jersey" },
    { id: "check", name: "Check" },
    { id: "tiedye", name: "Tie-dye" },
    { id: "camo", name: "Camo" },
  ],
  bottom: [
    { id: "plain", name: "Plain" },
    { id: "denim", name: "Denim" },
    { id: "track", name: "Side stripe" },
    { id: "check", name: "Check" },
    { id: "camo", name: "Camo" },
  ],
  shoes: [
    { id: "plain", name: "Plain" },
    { id: "sole", name: "Colour sole" },
    { id: "laces", name: "Laces" },
    { id: "barefoot", name: "Barefoot" },
  ],
} as const;

export type Piece = keyof typeof DESIGNS;
export const PIECES = Object.keys(DESIGNS) as Piece[];

export interface PieceStyle<P extends Piece = Piece> {
  design: (typeof DESIGNS)[P][number]["id"];
  /** Main colour (hex). `null` = the colour your VRoid model came with. */
  color: string | null;
  /** Second colour: stripes, print, sole… */
  accent: string;
}

/** Everything your avatar has on. */
export type Look = { [P in Piece]: PieceStyle<P> };

/** Your VRoid model's own clothes colours. */
export const BASE_COLOURS: Record<Piece, string> = { top: "#1c1c1e", bottom: "#1d1d21", shoes: "#f1f1f1" };

/** The colour of your model's skin (shown where a shoe colour would be when barefoot). */
export const SKIN_COLOUR = "#e1b7a5";

/** Swatches offered for each piece (any other colour can be picked too). */
export const SWATCHES: Record<Piece, string[]> = {
  top: ["#1c1c1e", "#f2f0ec", "#e4d9c4", "#8d9096", "#3a4d86", "#9ec9e6", "#4b8a5e", "#5d6340", "#9a3346", "#d9653b", "#e3b23c", "#8a6fb0"],
  bottom: ["#1d1d21", "#4a4c53", "#3b5377", "#7d9cc0", "#a99d86", "#9c8260", "#5d6340", "#e6e0d3", "#5b2f38", "#8d9096"],
  shoes: ["#f1f1f1", "#202125", "#c9b28f", "#8b5a3c", "#3a4d86", "#b5303c", "#4b8a5e", "#e3b23c"],
};
export const ACCENTS = ["#f2f0ec", "#1c1c1e", "#e08a2e", "#e3b23c", "#b5303c", "#e59aa8", "#3a4d86", "#4fa3d9", "#4b8a5e", "#8a6fb0"];
