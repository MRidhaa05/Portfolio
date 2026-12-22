import type { AssetDefinition } from "../../model/types";
import { SIDE_TABLE_HEIGHT, SideTable } from "./ui/SideTable";

export const sideTableAsset: AssetDefinition = {
  name: "Side table",
  category: "furniture",
  description: "Round standing-height pedestal table with a light oak top and a matte black base.",
  size: [0.64, SIDE_TABLE_HEIGHT, 0.64],
  viewpoint: { camera: [0.9, 1, 1.1], target: [0, 0.3, 0] },
  focusable: false,
  Component: SideTable,
};

export { SIDE_TABLE_HEIGHT };
