/** The colours the cat comes in. Each is a texture in public/models/room. */
export const CAT_COATS = [
  { id: "calico", name: "White, ginger and grey", file: "cat-calico.webp", swatches: ["#fbf3e2", "#e3a878", "#7d7976"] },
  { id: "white", name: "White", file: "cat-white.webp", swatches: ["#fffaf0"] },
  { id: "black", name: "Black", file: "cat-black.webp", swatches: ["#2c2b2b"] },
] as const;

export type CatCoat = (typeof CAT_COATS)[number]["id"];
