/**
 * Everyone whose 3D models are in the room: title, author, licence, source and what was
 * changed. Shown on the /credits page (linked from the notebook) and, in short, in the popup
 * over each model. Keep in sync with public/models/room/CREDITS.md.
 */
export interface ModelCredit {
  /** Key used by the assets that show this model (see `credit` in asset definitions). */
  id: string;
  title: string;
  /** Left out when the source doesn't name one. */
  author?: string;
  authorUrl?: string;
  license: keyof typeof LICENSES;
  source: string;
  /** The model's own page (or the pack it came in). */
  url?: string;
  /** Anyone else the source asks to be named. */
  note?: string;
  /** What we changed (CC BY asks you to say if you modified the work). */
  changes?: string;
}

export const LICENSES = {
  "CC BY 3.0": { name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/" },
  "CC BY 4.0": { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
  CC0: { name: "CC0 1.0 (public domain)", url: "https://creativecommons.org/publicdomain/zero/1.0/" },
} as const;

/** The pack most of the furniture came in. Its page names each model's author and licence. */
const OFFICE_PACK = "https://poly.pizza/bundle/The-Office-Pack-UGIy7YcQP9";
const office = { source: "The Office Pack on Poly Pizza", url: OFFICE_PACK } as const;

export const MODEL_CREDITS: ModelCredit[] = [
  {
    id: "gamingPc",
    title: "Custom Gaming PC",
    author: "Yolala1232",
    authorUrl: "https://sketchfab.com/Yolala1232",
    license: "CC BY 4.0",
    source: "Sketchfab",
    url: "https://sketchfab.com/3d-models/custom-gaming-pc-1a24273417534f69afa0f7c62b643ffc",
    changes: "case recoloured black, power supply relabelled, desk left out, graphics card, fans, CPU cooler and memory replaced, resized, simplified, textures packed into one",
  },
  {
    id: "graphicsCard",
    title: "XFX Mercury AMD Radeon RX 9060 XT White",
    author: "Maayan080",
    authorUrl: "https://sketchfab.com/Maayan080",
    license: "CC BY 4.0",
    source: "Sketchfab",
    url: "https://sketchfab.com/3d-models/xfx-mercury-amd-radeon-rx-9060-xt-white-bf7189f898f04cd9959d6a144fa3b965",
    changes: "recoloured black, model name added to the side, simplified, fitted inside the PC",
  },
  {
    id: "dualsense",
    title: "Playstation 5 Dualsense",
    author: "AHarmlessPotato",
    authorUrl: "https://sketchfab.com/AHarmlessPotato",
    license: "CC BY 4.0",
    source: "Sketchfab",
    url: "https://sketchfab.com/3d-models/playstation-5-dualsense-878c1f882808477ab81c2fe86d5a3936",
    changes: "resized, simplified, textures made smaller",
  },
  { id: "monitor", title: "Wide Monitor Model 1", author: "Hexalore", authorUrl: "https://www.blendswap.com/profile/1389331", license: "CC BY 4.0", source: "Blend Swap", url: "https://www.blendswap.com/blend/28838", changes: "converted to glTF, resized, my own picture on the screen" },
  { id: "keyboard", title: "Sharkoon Skiller Mech Keyboard (illuminated)", author: "Wind Kanter", authorUrl: "https://www.blendswap.com/profile/1147316", license: "CC0", source: "Blend Swap", url: "https://www.blendswap.com/blend/25350", changes: "converted to glTF, resized" },
  { id: "mouse", title: "Logitech G502 gaming mouse", license: "CC0", source: "Blend Swap (#81100)", changes: "converted to glTF, resized" },
  { id: "standingDesk", title: "Standing Desk", author: "dook", license: "CC BY 3.0", ...office, changes: "lowered to sitting height, parts left out, recoloured" },
  { id: "chair", title: "Chair", author: "CMHT Oculus", license: "CC BY 3.0", ...office, changes: "resized, recoloured" },
  { id: "bed", title: "Bed", author: "CMHT Oculus", license: "CC BY 3.0", source: "Poly Pizza", url: "https://poly.pizza/m/8qxEypin78N", changes: "resized, materials adjusted" },
  { id: "closet", title: "Closet", author: "Poly by Google", license: "CC BY 3.0", source: "Poly Pizza", url: "https://poly.pizza/m/5uOaA1DxHrq", changes: "resized, doors re-hinged, wood finish and handles added" },
  { id: "barbell", title: "Barbell", author: "J-Toastie", license: "CC BY 3.0", source: "Poly Pizza", url: "https://poly.pizza/m/S3myL1W9d7", changes: "resized, materials adjusted" },
  { id: "gymMat", title: "Gymmat", author: "Zsky", license: "CC BY 3.0", source: "Poly Pizza", url: "https://poly.pizza/m/gHLnNRu37P", changes: "resized, recoloured" },
  {
    id: "chessSet",
    title: "A Beautiful Game",
    author: "MaterialX Project (ASWF)",
    license: "CC BY 4.0",
    source: "Khronos glTF Sample Assets",
    url: "https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ABeautifulGame",
    note: "Original model by Moeen Sayed and Mujtaba Sayed for SideFX, © 2020 Academy Software Foundation. glTF conversion by Ed Mackey.",
    changes: "resized, textures and meshes compressed, the pawn tops' glass made cheaper to draw",
  },
  { id: "chessHeirloom", title: "Chess Set", author: "Riley Queen", license: "CC0", source: "Poly Haven", url: "https://polyhaven.com/a/chess_set", changes: "one of each piece kept, resized, textures repacked" },
  {
    id: "cat",
    title: "Chonky Cat Trio",
    author: "Kanna-Nakajima",
    authorUrl: "https://sketchfab.com/Kanna-nakajima",
    license: "CC BY 4.0",
    source: "Sketchfab",
    url: "https://sketchfab.com/3d-models/chonky-cat-trio-d9a2d94179384803af7456d633283496",
    changes: "one cat with the three coats, resized, simplified, re-rigged, animations added, textures made smaller",
  },
  { id: "quaternius", title: "Light Floor, Light Desk, Night Stand and Curtains Double", author: "Quaternius", license: "CC0", ...office, changes: "resized, recoloured, curtains split into two panels" },
  { id: "armchair", title: "Modern Arm Chair 01", author: "Vibrant Nordic", license: "CC0", source: "Poly Haven", url: "https://polyhaven.com/a/modern_arm_chair_01", changes: "resized, simplified, leather and wood recoloured, textures packed into one" },
  {
    id: "prayerRug",
    title: "Carpet with Triple-Arch Design",
    license: "CC0",
    source: "The Metropolitan Museum of Art",
    url: "https://www.metmuseum.org/art/collection/search/447509",
    note: "Ottoman court rug, about 1575–90. The James F. Ballard Collection, Gift of James F. Ballard, 1922 (22.100.51).",
    changes: "photograph straightened, worn patches filled in, colours restored, used on a folding mat built in code",
  },
  {
    id: "prayerRugSenneh",
    title: "\"Senneh\" Prayer Rug",
    license: "CC0",
    source: "The Metropolitan Museum of Art",
    url: "https://www.metmuseum.org/art/collection/search/452193",
    note: "Northwestern Iran, late 18th to early 19th century. Gift of Joseph V. McMullan, 1970 (1970.302.8).",
    changes: "photograph straightened, stained right half replaced by the left half mirrored, colours restored, used on a folding mat built in code",
  },
];

/** Short credit for a model, for the popup when you aim at or hover over it, e.g. "Bed by CMHT Oculus · CC BY 3.0 via Poly Pizza". */
export function creditLine(id: string | undefined): string | null {
  const c = MODEL_CREDITS.find((m) => m.id === id);
  if (!c) return null;
  return `${c.title}${c.author ? ` by ${c.author}` : ""} · ${c.license} via ${c.source}`;
}
