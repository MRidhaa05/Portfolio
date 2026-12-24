"use client";

import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import { useDisposable } from "@/shared/three";
import { matDesign, type MatDesignId } from "../lib/matDesigns";
import { createMatGeometry } from "../lib/matGeometry";
import { useMatTexture } from "../lib/useMatTexture";

/**
 * A woven prayer mat that really folds. `open` is read every frame: 0 = folded up, 1 = flat
 * on the floor. Flat, its middle is the origin and its head (the arches) points to -Z; see
 * `FOLDED` for where it is when folded.
 */
export function PrayerMat({ open, design = "ottoman" }: { open: RefObject<number>; design?: MatDesignId }) {
  const mat = useDisposable(createMatGeometry);
  const map = useMatTexture(matDesign(design).texture);
  useFrame(() => mat.setOpen(open.current));
  if (!map) return null;
  return (
    <mesh geometry={mat.geometry} castShadow receiveShadow>
      <meshStandardMaterial map={map} roughness={0.95} />
    </mesh>
  );
}
