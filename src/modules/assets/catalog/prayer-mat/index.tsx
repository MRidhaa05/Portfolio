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
  description: "Woven prayer mat with a niche and a hanging lamp. Folds up, and opens flat on the floor.",
  size: [PRAYER_MAT.width, 0.04, PRAYER_MAT.length],
  viewpoint: { camera: [0.5, 1.2, 1.2], target: [0, 0, 0] },
  solid: false,
  Component: StandalonePrayerMat,
};

export { FOLDED, PRAYER_MAT } from "./lib/fold";
export { PrayerMat } from "./ui/PrayerMat";
