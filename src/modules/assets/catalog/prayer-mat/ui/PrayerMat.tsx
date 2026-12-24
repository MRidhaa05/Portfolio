"use client";

import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import { useDisposable } from "@/shared/three";
import { createMatGeometry } from "../lib/matGeometry";
import { createMatTexture } from "../lib/matTexture";

/**
 * A woven prayer mat that really folds. `open` is read every frame: 0 = folded up, 1 = flat
 * on the floor. Flat, its middle is the origin and its head (the arch) points to -Z; see
 * `FOLDED` for where it is when folded.
 */
export function PrayerMat({ open }: { open: RefObject<number> }) {
  const mat = useDisposable(createMatGeometry);
  const map = useDisposable(createMatTexture);
  useFrame(() => mat.setOpen(open.current));
  return (
    <mesh geometry={mat.geometry} castShadow receiveShadow>
      <meshStandardMaterial map={map} roughness={0.95} />
    </mesh>
  );
}
