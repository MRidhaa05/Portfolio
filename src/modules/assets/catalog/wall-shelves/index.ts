import type { AssetDefinition } from "../../model/types";
import { WALL_SHELVES } from "./lib/geometry";
import { WallShelves } from "./ui/WallShelves";

export const wallShelvesAsset: AssetDefinition = {
  name: "Wall shelves",
  category: "furniture",
  description: "Two walnut shelves on black steel rails, with headphones, records, a kettlebell, chess pieces, prayer beads and books.",
  size: [WALL_SHELVES.width, WALL_SHELVES.heights[1] + 0.32, WALL_SHELVES.depth],
  viewpoint: { camera: [0.9, 1.6, 1.8], target: [0, 1.45, 0.1] },
  focusable: false,
  Component: WallShelves,
};

export { WALL_SHELVES };
