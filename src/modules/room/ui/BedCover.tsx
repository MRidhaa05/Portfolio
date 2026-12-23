"use client";

import { useEffect } from "react";
import { BedBlanket, type ClothCapsule } from "@/modules/assets";
import { useBedStore } from "../model/bed.store";
import { BED_PLACE } from "../config/layout";
import { useRoomStore } from "../model/room.store";

/**
 * Your body asleep, as capsules the duvet drapes over (bed space): joint positions
 * measured from your avatar in its sleeping pose (head on the pillow, arms by the
 * sides, toes up). The head stays out.
 */
const SLEEPING_BODY: ClothCapsule[] = [
  { a: [-0.08, 0.66, 0], b: [-0.42, 0.66, 0], r: 0.15 }, // torso
  ...([-1, 1] as const).flatMap((side): ClothCapsule[] => {
    const z = (left: number, right: number) => (side < 0 ? left : right);
    return [
      { a: [-0.51, 0.64, z(-0.17, 0.185)], b: [-0.28, 0.67, z(-0.19, 0.21)], r: 0.07 }, // upper arm
      { a: [-0.28, 0.67, z(-0.19, 0.21)], b: [-0.03, 0.77, z(-0.22, 0.235)], r: 0.07 }, // forearm
      { a: [-0.03, 0.77, z(-0.22, 0.235)], b: [0.1, 0.78, z(-0.24, 0.25)], r: 0.08 }, // hand (with a margin: fingers stick up)
      { a: [-0.03, 0.67, z(-0.09, 0.094)], b: [0.31, 0.69, z(-0.115, 0.086)], r: 0.085 }, // thigh
      { a: [0.31, 0.69, z(-0.115, 0.086)], b: [0.73, 0.62, z(-0.15, 0.076)], r: 0.065 }, // shin
      { a: [0.73, 0.62, z(-0.15, 0.076)], b: [0.83, 0.8, z(-0.155, 0.072)], r: 0.08 }, // trainers, toes up
    ];
  }),
];

/**
 * The duvet on the bed: over you while you sleep, thrown off during the wake-up
 * intro (so the bed is messy once you're up), and made again if you make the bed
 * (see bed.store.ts). One instance for all of it, so the cloth keeps
 * the shape it was really thrown into.
 */
export function BedCover() {
  const progress = useRoomStore((s) => (s.mode === "waking" ? s.blanket : s.awake ? 1 : 0));
  const spread = useBedStore((s) => s.spread);
  const tucked = useBedStore((s) => s.tucked);
  // Back in bed: it's messy again when you next get up.
  useEffect(() => {
    if (progress === 0) useBedStore.getState().messUp();
  }, [progress]);
  return (
    <group position={[BED_PLACE.x, 0, BED_PLACE.z]}>
      <BedBlanket progress={progress} bodies={SLEEPING_BODY} making={{ spread, tucked }} />
    </group>
  );
}
