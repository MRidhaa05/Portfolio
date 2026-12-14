import type { AssetDefinition } from "../../model/types";
import { PictureFrame } from "./ui/PictureFrame";

export const pictureFrameAsset: AssetDefinition = {
  name: "Framed picture",
  action: "Take a closer look",
  category: "art",
  description: "A framed poster or print for the wall. Shows an image you add to /public.",
  size: [0.75, 1.05, 0.05],
  viewpoint: { camera: [0, 0, 1.9], target: [0, 0, 0] },
  solid: false,
  Component: PictureFrame,
};
