/**
 * The patterns the mat comes in. Each picture has the same parts (see `MAT_UV`): on the left
 * its face, with the niche towards the top; top right its paler reverse; below that plain wool
 * for the edges and the fringe.
 */
export interface MatDesign {
  id: string;
  name: string;
  description: string;
  texture: string;
  /** Its main colours, for the menu. */
  swatches: readonly string[];
  /** The rug it was photographed from (id in src/shared/config/credits.ts). */
  credit?: string;
}

export const MAT_DESIGNS = [
  {
    id: "ottoman",
    name: "Ottoman arches",
    description: "Three red and navy arches with a hanging lamp, from a palace rug of about 1580.",
    texture: "/textures/prayer-rug.webp",
    swatches: ["#a3262b", "#5f8587", "#1c2231"],
    credit: "prayerRug",
  },
  {
    id: "emerald",
    name: "Emerald lamp",
    description: "Deep green with a golden lamp, a vase of tulips and a flowering vine.",
    texture: "/textures/prayer-mats/emerald.webp",
    swatches: ["#1c6a4e", "#cd9f47", "#9c3b2c"],
  },
  {
    id: "midnight",
    name: "Midnight stars",
    description: "Navy and gold, with star tiles round a night sky.",
    texture: "/textures/prayer-mats/midnight.webp",
    swatches: ["#14213f", "#5f86b5", "#c9a45a"],
  },
  {
    id: "sand",
    name: "Desert arches",
    description: "Sand with plain arches in terracotta, ochre and olive.",
    texture: "/textures/prayer-mats/sand.webp",
    swatches: ["#dcc79d", "#9f4529", "#6d7550"],
  },
  {
    id: "plum",
    name: "Plum garden",
    description: "Plum and rose, with a scalloped arch full of small flowers.",
    texture: "/textures/prayer-mats/plum.webp",
    swatches: ["#4b1f3f", "#a84f63", "#f0e2cf"],
  },
  {
    id: "senneh",
    name: "Persian blossoms",
    description: "Rows of blossoms on dark blue, from a Persian rug about 200 years old.",
    texture: "/textures/prayer-mats/senneh.webp",
    swatches: ["#1a1d2b", "#c4473a", "#d8c39c"],
    credit: "prayerRugSenneh",
  },
] as const satisfies readonly MatDesign[];

export type MatDesignId = (typeof MAT_DESIGNS)[number]["id"];

export const matDesign = (id: MatDesignId): MatDesign => MAT_DESIGNS.find((d) => d.id === id) ?? MAT_DESIGNS[0];
