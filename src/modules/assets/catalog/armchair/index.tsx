import type { AssetDefinition } from "../../model/types";
import { ARMCHAIR_SEAT, Armchair } from "./ui/Armchair";

export const armchairAsset: AssetDefinition = {
  name: "Armchair",
  category: "furniture",
  description: "Compact sage lounge armchair on oak legs.",
  size: [0.7, 0.8, 0.66],
  viewpoint: { camera: [0.9, 1, 1.2], target: [0, 0.45, 0] },
  focusable: false,
  Component: () => <Armchair />,
};

export { ARMCHAIR_SEAT };
