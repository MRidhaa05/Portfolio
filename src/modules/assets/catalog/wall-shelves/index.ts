import type { AssetDefinition } from "../../model/types";
import { WALL_SHELVES } from "./lib/geometry";
import { WallShelves } from "./ui/WallShelves";

export const wallShelvesAsset: AssetDefinition = {
  name: "Wall shelf",
  category: "furniture",
  description: "A walnut shelf on black steel brackets, with amber prayer beads on a brass tray and a row of bound books.",
  size: [WALL_SHELVES.width, WALL_SHELVES.height + 0.26, WALL_SHELVES.depth],
  viewpoint: { camera: [0.5, 1.6, 1.3], target: [0, 1.28, 0.15] },
  focusable: false,
  Component: WallShelves,
};

export { WALL_SHELVES };
