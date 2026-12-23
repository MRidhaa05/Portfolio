/**
 * Third-party 3D models used in the room, with their CC-BY attribution (title, author,
 * licence link, source, changes). Not shown in the app for now; if the site is ever
 * published, these must be shown somewhere visitors can find (e.g. a /credits page).
 * Keep in sync with public/models/room/CREDITS.md.
 */
export interface ModelCredit {
  /** Key used by the assets that show this model (see `credit` in asset definitions). */
  id: string;
  title: string;
  author: string;
  license: "CC-BY" | "CC0";
  licenseUrl: string;
  source: string;
  /** The model's own page. */
  url?: string;
  /** What we changed (CC-BY asks you to say if you modified the work). */
  changes?: string;
}

const CC_BY_3 = "https://creativecommons.org/licenses/by/3.0/";
const CC_BY_4 = "https://creativecommons.org/licenses/by/4.0/";

export const MODEL_CREDITS: ModelCredit[] = [
  { id: "barbell", title: "Barbell", author: "J-Toastie", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", url: "https://poly.pizza/m/S3myL1W9d7", changes: "resized, materials adjusted" },
  { id: "gymMat", title: "Gymmat", author: "Zsky", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", url: "https://poly.pizza/m/gHLnNRu37P", changes: "resized, recoloured" },
  { id: "dumbbell", title: "Dumbell", author: "Zsky", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", url: "https://poly.pizza/m/hOBP8R1z1f", changes: "resized, recoloured" },
  { id: "bed", title: "Bed", author: "CMHT Oculus", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", url: "https://poly.pizza/m/8qxEypin78N", changes: "resized, materials adjusted" },
  { id: "mirror", title: "Mirror", author: "Zsky", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", url: "https://poly.pizza/m/fQZYQYysyU", changes: "recoloured, live reflection added" },
  { id: "closet", title: "Closet", author: "Poly by Google", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", url: "https://poly.pizza/m/5uOaA1DxHrq", changes: "resized, doors re-hinged, wood finish and handles added" },
  {
    id: "chessSet",
    title: "A Beautiful Game",
    author: "MaterialX Project (ASWF)",
    license: "CC-BY",
    licenseUrl: CC_BY_4,
    source: "Khronos glTF Sample Assets",
    url: "https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ABeautifulGame",
    changes:
      "Original model by Moeen Sayed and Mujtaba Sayed for SideFX, released by the Academy Software Foundation (© 2020 ASWF, CC BY 4.0); glTF conversion by Ed Mackey (CC BY 4.0). We resized it, compressed its textures and meshes, and made the pawn tops' glass cheaper to draw.",
  },
  { id: "chessHeirloom", title: "Chess Set", author: "Riley Queen", license: "CC0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/", source: "Poly Haven", url: "https://polyhaven.com/a/chess_set", changes: "one of each piece kept, resized, repacked with two WebP textures" },
  { id: "dualsense", title: "Playstation 5 Dualsense", author: "AHarmlessPotato", license: "CC-BY", licenseUrl: CC_BY_4, source: "Sketchfab", url: "https://sketchfab.com/3d-models/playstation-5-dualsense-878c1f882808477ab81c2fe86d5a3936", changes: "resized, meshes simplified, textures shrunk to WebP" },
  // Office Pack (Poly Pizza bundle). TODO: replace with each model's own attribution
  // line from its Poly Pizza page — the downloaded files don't include their authors.
  { id: "standingDesk", title: "Standing Desk", author: "see Poly Pizza (Office Pack)", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", changes: "lowered to sitting height, parts hidden, recoloured" },
  { id: "chair", title: "Chair", author: "see Poly Pizza (Office Pack)", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", changes: "resized, recoloured" },
  { id: "officePack", title: "Houseplant, Plant - White Pot, Light Floor, Light Desk, Night Stand, Curtains Double, Rug Round", author: "see Poly Pizza (Office Pack)", license: "CC-BY", licenseUrl: CC_BY_3, source: "Poly Pizza", changes: "resized, recoloured" },
];

/**
 * Short credit for a model, for the popup when you aim at or hover over it, e.g.
 * "Bed by CMHT Oculus · CC-BY". Office Pack models whose author isn't known yet say so.
 */
export function creditLine(id: string | undefined): string | null {
  const c = MODEL_CREDITS.find((m) => m.id === id);
  if (!c) return null;
  if (c.author.startsWith("see ")) return `Model: Office Pack via ${c.source} · ${c.license}`;
  return `${c.title} by ${c.author} · ${c.license} via ${c.source}`;
}
