import type { AssetDefinition } from "../../model/types";
import { CONSOLE, MediaConsole } from "./ui/MediaConsole";

export const mediaConsoleAsset: AssetDefinition = {
  name: "Record player & speakers",
  category: "music",
  description: "Walnut media console with a spinning record player and tower speakers.",
  size: [CONSOLE.width + 0.8, 1.0, CONSOLE.depth],
  viewpoint: { camera: [0.6, 1.2, 1.8], target: [0, 0.6, 0] },
  focusable: false,
  Component: MediaConsole,
};
