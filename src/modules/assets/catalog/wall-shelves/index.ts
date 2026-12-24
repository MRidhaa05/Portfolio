import type { AssetDefinition } from "../../model/types";
import { WALL_SHELVES } from "./lib/geometry";
import { WallShelves } from "./ui/WallShelves";

export const wallShelvesAsset: AssetDefinition = {
  name: "Wall shelves",
  category: "furniture",
  description: "Three walnut shelves on black steel rails, with a vase, a bowl and a small box.",
  size: [WALL_SHELVES.width, WALL_SHELVES.heights[2] + 0.24, WALL_SHELVES.depth],
  viewpoint: { camera: [0.9, 1.6, 1.8], target: [0, 1, 0.1] },
  focusable: false,
  Component: WallShelves,
};

export { WALL_SHELVES };
