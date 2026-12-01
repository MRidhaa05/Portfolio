/**
 * 3D design tokens for the "clean modern minimal" look.
 * Use these instead of hard-coding colours inside assets so the whole room
 * can be re-themed from one place.
 */
export const palette = {
  wall: "#efe7dc",
  /** Painted accent wall behind the desk and wardrobe (a muted sage, like the armchairs). */
  accentWall: "#7f8f78",
  skirting: "#e4dccf",
  floorOak: "#cfae84",
  floorOakGrain: "#9c7650",
  lightWood: "#e7d6bb",
  lightWoodGrain: "#b99870",
  walnut: "#6b4a33",
  walnutGrain: "#3c281b",
  ebony: "#26211e",
  ivory: "#ece2d0",
  charcoal: "#2a2a2a",
  metal: "#1f1f1f",
  glass: "#dfe9f2",
  accent: "#8a9a7b",
  selection: "#f2b544",
} as const;

export type PaletteColor = keyof typeof palette;
