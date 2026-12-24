import type { AssetDefinition } from "../../model/types";
import { CONSOLE } from "./lib/dimensions";
import { MediaConsole } from "./ui/MediaConsole";

export const mediaConsoleAsset: AssetDefinition = {
  name: "Record player & amplifier",
  category: "music",
  description: "Walnut hi-fi console full of records, with a spinning turntable and an amplifier on top.",
  size: [CONSOLE.width, CONSOLE.height, CONSOLE.depth],
  viewpoint: { camera: [0.6, 1.2, 1.8], target: [0, 0.45, 0] },
  focusable: false,
  Component: MediaConsole,
};
