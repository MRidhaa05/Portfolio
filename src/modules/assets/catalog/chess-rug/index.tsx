import type { AssetDefinition } from "../../model/types";
import { CHESS_RUG } from "./lib/rugGeometry";
import { ChessRug } from "./ui/ChessRug";

export const chessRugAsset: AssetDefinition = {
  name: "Modern rug",
  category: "furniture",
  description: "Flat-woven wool rug in warm greys, with slim ivory lines and a dark bound edge.",
  size: [CHESS_RUG.length, 0.01, CHESS_RUG.width],
  viewpoint: { camera: [0.8, 2.4, 2.2], target: [0, 0, 0] },
  focusable: false,
  solid: false,
  Component: ChessRug,
};
