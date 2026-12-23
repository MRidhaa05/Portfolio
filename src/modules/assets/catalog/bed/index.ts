import type { AssetDefinition } from "../../model/types";
import { BED, Bed } from "./ui/Bed";

export const bedAsset: AssetDefinition = {
  name: "Bed",
  credit: "bed",
  category: "furniture",
  description: "Queen bed with a wooden frame and white linen.",
  size: [BED.length, 0.6, BED.width],
  viewpoint: { camera: [2.2, 1.6, 1.4], target: [0, 0.5, 0] },
  focusable: false,
  Component: Bed,
};

export { BED } from "./ui/Bed";
export { BED_CORNERS, BedBlanket, type BedMaking } from "./ui/BedBlanket";
export type { ClothCapsule } from "./lib/cloth";
