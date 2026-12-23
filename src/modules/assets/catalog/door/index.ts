import type { AssetDefinition } from "../../model/types";
import { DOOR, Door } from "./ui/Door";

export const doorAsset: AssetDefinition = {
  name: "Door",
  category: "furniture",
  description: "Walnut panel door with a white frame and a black lever handle. Hangs on a wall.",
  size: [DOOR.width + DOOR.casing * 2, DOOR.height + DOOR.casing, DOOR.handleReach],
  viewpoint: { camera: [0.9, 1.35, 3], target: [0, 1.05, 0] },
  focusable: false,
  Component: Door,
};
