import type { AssetDefinition } from "../../model/types";
import { DESK } from "./lib/dimensions";
import { Desk } from "./ui/Desk";

export const deskAsset: AssetDefinition = {
  name: "Desk & computer",
  action: "Sit down — click the screen to open my portfolio",
  credit: "standingDesk",
  category: "tech",
  description: "Standing desk (in sit mode) with a 27″ monitor, an RGB keyboard, a TV mounted above and a PC tower. The monitor opens the portfolio.",
  size: [DESK.width, 2.3, DESK.depth],
  viewpoint: { camera: [0.9, 1.6, 2.0], target: [-0.1, 1.0, -0.05] },
  hint: "Click the screen to open my portfolio",
  Component: Desk,
};

export { DESK, MOUSE, SCREEN } from "./lib/dimensions";
