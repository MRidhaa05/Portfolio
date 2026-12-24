"use client";

import { useDisposable } from "@/shared/three";
import { createRugGeometry } from "../lib/rugGeometry";
import { createRugPicture } from "../lib/rugPicture";

/** Lies flat, its middle at the origin and its long side along X. */
export function ChessRug() {
  const geometry = useDisposable(createRugGeometry);
  const picture = useDisposable(createRugPicture);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial map={picture} roughness={0.95} />
    </mesh>
  );
}
