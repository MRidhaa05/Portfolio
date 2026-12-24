"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import * as THREE from "three";
import { useDisposable } from "@/shared/three";
import { createMatGeometry } from "../lib/matGeometry";
import { MAT_TEXTURE } from "../lib/matTexture";

/**
 * A woven prayer mat that really folds. `open` is read every frame: 0 = folded up, 1 = flat
 * on the floor. Flat, its middle is the origin and its head (the arches) points to -Z; see
 * `FOLDED` for where it is when folded.
 */
export function PrayerMat({ open }: { open: RefObject<number> }) {
  const mat = useDisposable(createMatGeometry);
  const map = useTexture(MAT_TEXTURE, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
  });
  useFrame(() => mat.setOpen(open.current));
  return (
    <mesh geometry={mat.geometry} castShadow receiveShadow>
      <meshStandardMaterial map={map} roughness={0.95} />
    </mesh>
  );
}
