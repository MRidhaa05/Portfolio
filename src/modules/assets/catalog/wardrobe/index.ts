import type { AssetDefinition } from "../../model/types";
import { WARDROBE, Wardrobe } from "./ui/Wardrobe";

export const wardrobeAsset: AssetDefinition = {
  name: "Wardrobe",
  action: "Change your outfit",
  credit: "closet",
  category: "furniture",
  description: "Oak wardrobe with a rail of shirts. Open it to change your outfit.",
  size: [WARDROBE.width, WARDROBE.height, WARDROBE.depth],
  // In front of the open wardrobe, looking at you standing in front of it.
  viewpoint: { camera: [0.3, 1.5, 4.8], target: [0, 0.5, 1.0] },
  hint: "Pick an outfit from the rail to wear it",
  Component: Wardrobe,
};
