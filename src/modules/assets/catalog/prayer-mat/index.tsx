"use client";

import { useEffect, useRef } from "react";
import type { AssetDefinition, AssetProps } from "../../model/types";
import { PRAYER_MAT } from "./lib/fold";
import { PrayerMat } from "./ui/PrayerMat";

/** On its own (the lab): open while it's in focus, folded otherwise. */
function StandalonePrayerMat({ active }: AssetProps) {
  const open = useRef(0);
  useEffect(() => {
    open.current = active ? 1 : 0;
  }, [active]);
  return <PrayerMat open={open} />;
}

export const prayerMatAsset: AssetDefinition = {
  name: "Prayer mat",
  category: "decor",
  description: "Prayer mat in six designs, two of them from museum rugs. Folds up, and opens flat on the floor.",
  size: [PRAYER_MAT.width, 0.05, PRAYER_MAT.length],
  viewpoint: { camera: [0.8, 1.9, 1.9], target: [0, 0, 0] },
  solid: false,
  credit: "prayerRug",
  Component: StandalonePrayerMat,
};

export { FOLDED, PRAYER_MAT } from "./lib/fold";
export { MAT_DESIGNS, matDesign, type MatDesignId } from "./lib/matDesigns";
export { PrayerMat } from "./ui/PrayerMat";
