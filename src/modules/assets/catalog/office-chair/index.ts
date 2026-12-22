import type { AssetDefinition } from "../../model/types";
import { OfficeChair, SEAT_HEIGHT } from "./ui/OfficeChair";

export const officeChairAsset: AssetDefinition = {
  name: "Office chair",
  credit: "chair",
  category: "furniture",
  description: "Padded office chair on a five-star base.",
  size: [0.62, 1.0, 0.62],
  viewpoint: { camera: [0.8, 1.0, 1.2], target: [0, 0.5, 0] },
  focusable: false,
  Component: OfficeChair,
};

export { SEAT_HEIGHT };
