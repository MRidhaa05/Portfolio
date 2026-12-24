import type { AssetDefinition } from "../../model/types";
import { WALL_SPEAKER } from "./lib/geometry";
import { WallSpeaker } from "./ui/WallSpeaker";

export const wallSpeakerAsset: AssetDefinition = {
  name: "Wall speaker",
  category: "music",
  description: "Walnut speaker on a wall bracket: a tweeter, two woofers and a bass port.",
  size: [WALL_SPEAKER.width, WALL_SPEAKER.height, WALL_SPEAKER.depth],
  viewpoint: { camera: [0.5, 0.15, 1.1], target: [0, 0, 0.1] },
  focusable: false,
  Component: WallSpeaker,
};

export { WALL_SPEAKER };
