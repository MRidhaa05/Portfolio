import type { AssetDefinition } from "../../model/types";
import { CAFE_TABLE_HEIGHT, CafeTable } from "./ui/CafeTable";

export const cafeTableAsset: AssetDefinition = {
  name: "Café table",
  category: "furniture",
  description: "Small round walnut table on a black pedestal, at a comfortable seated height.",
  size: [0.84, CAFE_TABLE_HEIGHT, 0.84],
  viewpoint: { camera: [1, 1.1, 1.2], target: [0, 0.4, 0] },
  focusable: false,
  Component: CafeTable,
};

export { CAFE_TABLE_HEIGHT };
