import type { AssetDefinition } from "../../model/types";
import { ChessSet } from "./ui/ChessSet";

export const chessSetAsset: AssetDefinition = {
  name: "Chess set",
  action: "Play chess against me",
  category: "games",
  credit: "chessSet",
  description: "Chess against the character across the board, with openings, lessons and famous games. Eleven boards, eight finishes and four shapes of piece.",
  size: [0.565, 0.11, 0.565],
  viewpoint: { camera: [0, 0.75, 0.85], target: [0, 0.02, 0] },
  hint: "Click or drag a piece to move it",
  solid: false,
  Component: ChessSet,
};
