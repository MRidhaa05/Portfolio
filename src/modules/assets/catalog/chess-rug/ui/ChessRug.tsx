"use client";

import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { useDisposable } from "@/shared/three";
import { createRugGeometry } from "../lib/rugGeometry";

/**
 * The rug's picture: a real one, the "Silk Kashan Carpet" (Iran, second half of the 16th
 * century), photographed by its museum (see `chessRug` in the credits) and straightened.
 */
const RUG_TEXTURE = "/textures/chess-rug.webp";

/** Lies flat, its middle at the origin and its long side along X. */
export function ChessRug() {
  const geometry = useDisposable(createRugGeometry);
  const map = useTexture(RUG_TEXTURE, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
  });
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial map={map} roughness={0.95} />
    </mesh>
  );
}
