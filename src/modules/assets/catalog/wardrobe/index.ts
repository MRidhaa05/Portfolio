import type { AssetDefinition } from "../../model/types";
import { WARDROBE, Wardrobe } from "./ui/Wardrobe";

export const wardrobeAsset: AssetDefinition = {
  name: "Wardrobe",
  action: "Change your outfit",
  credit: "closet",
  category: "furniture",
  description: "Walnut wardrobe full of clothes. Open it to put together your outfit.",
  size: [WARDROBE.width, WARDROBE.height, WARDROBE.depth],
  // In front of the open wardrobe: you, head to toe, with what's inside beside you.
  viewpoint: { camera: [0.25, 1.35, 5.0], target: [-0.2, 0.98, 0.9] },
  hint: "Pick an outfit, or put together your own",
  Component: Wardrobe,
};
