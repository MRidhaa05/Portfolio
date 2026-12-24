import type { AssetDefinition } from "../../model/types";
import { CHESS_RUG } from "./lib/rugGeometry";
import { ChessRug } from "./ui/ChessRug";

export const chessRugAsset: AssetDefinition = {
  name: "Persian rug",
  category: "furniture",
  description: "Kashan rug with a navy medallion on a crimson field of flowers and animals.",
  size: [CHESS_RUG.length + 2 * CHESS_RUG.fringe, 0.01, CHESS_RUG.width],
  viewpoint: { camera: [0.8, 2.4, 2.2], target: [0, 0, 0] },
  focusable: false,
  solid: false,
  credit: "chessRug",
  Component: ChessRug,
};
