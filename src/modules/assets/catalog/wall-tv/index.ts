import type { AssetDefinition } from "../../model/types";
import { MUSIC_TV, WallTv } from "./ui/WallTv";

export const wallTvAsset: AssetDefinition = {
  name: "Music TV",
  action: "Pick an artist or playlist to play",
  category: "music",
  description: "65-inch wall-mounted TV for the music wall.",
  size: [MUSIC_TV.width, MUSIC_TV.height, MUSIC_TV.depth],
  viewpoint: { camera: [0, -0.05, 2.35], target: [0, -0.05, 0] },
  hint: "Pick an artist or playlist on the TV",
  solid: false,
  Component: WallTv,
};

export { MUSIC_TV };
