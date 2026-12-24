import { Model } from "../../lib/Model";
import { preloadModel } from "../../lib/models";
import type { AssetDefinition } from "../../model/types";

const FILE = "armchair.glb";
/** Low enough for the arms to slide under the chess table; the seat is 45 cm high. */
const FIT = { height: 0.82 };

preloadModel(FILE);

/** You sit facing +Z. */
export const armchairAsset: AssetDefinition = {
  name: "Armchair",
  category: "furniture",
  description: "Lounge armchair with cognac leather cushions on a walnut frame.",
  size: [0.66, 0.82, 0.79],
  viewpoint: { camera: [0.9, 1, 1.2], target: [0, 0.42, 0] },
  focusable: false,
  credit: "armchair",
  Component: () => <Model file={FILE} fit={FIT} />,
};
