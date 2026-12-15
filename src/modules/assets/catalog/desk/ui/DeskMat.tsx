"use client";

import { useDisposable } from "@/shared/three";
import { createDeskMatTexture } from "../lib/deskMatTexture";
import type * as THREE from "three";

/** Desk mat size (metres): one long cloth mat under both the keyboard and the mouse. */
export const DESK_MAT = { width: 0.8, depth: 0.4, thickness: 0.003 } as const;

/** Extended desk mat with anime sea artwork and a glowing RGB edge. Origin = centre of its underside. */
export function DeskMat({ glow }: { glow: THREE.Material }) {
  const art = useDisposable(createDeskMatTexture);
  const { width, depth, thickness } = DESK_MAT;
  return (
    <group>
      <mesh position-y={thickness / 2} receiveShadow>
        <boxGeometry args={[width, thickness, depth]} />
        <meshStandardMaterial color="#0e0f12" roughness={0.95} />
      </mesh>
      <mesh position-y={thickness + 0.0002} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[width - 0.01, depth - 0.01]} />
        <meshStandardMaterial map={art} roughness={0.9} />
      </mesh>
      {/* RGB edge, just proud of the cloth */}
      <mesh position-y={thickness / 2 - 0.0003} material={glow}>
        <boxGeometry args={[width + 0.004, thickness - 0.001, depth + 0.004]} />
      </mesh>
    </group>
  );
}
