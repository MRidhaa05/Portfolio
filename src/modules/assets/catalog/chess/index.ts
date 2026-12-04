import type { AssetDefinition } from "../../model/types";
import { ChessSet } from "./ui/ChessSet";

export const chessSetAsset: AssetDefinition = {
  name: "Chess set",
  action: "Play a game of chess",
  category: "games",
  credit: "chessSet",
  description: "Playable chess set with four looks: classic black and white, wooden, tournament and marble (\"A Beautiful Game\"). Real chess rules.",
  size: [0.565, 0.11, 0.565],
  viewpoint: { camera: [0.5, 0.9, 1.35], target: [0, 0.26, -0.22] },
  hint: "Click a piece, then a square to move it",
  solid: false,
  Component: ChessSet,
};
