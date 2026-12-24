"use client";

import { useDisposable } from "@/shared/three";
import { Walnut } from "../../../lib/walnut";
import { createBlackParts, createCabinet, createCones, createCopper, createMetal } from "../lib/geometry";

/** A walnut speaker held on the wall by a bracket. Origin = its centre, on the wall, facing +Z. */
export function WallSpeaker() {
  const cabinet = useDisposable(createCabinet);
  const black = useDisposable(createBlackParts);
  const cones = useDisposable(createCones);
  const metal = useDisposable(createMetal);
  const copper = useDisposable(createCopper);
  return (
    <group>
      <mesh geometry={cabinet} castShadow receiveShadow>
        <Walnut />
      </mesh>
      <mesh geometry={black} receiveShadow>
        <meshStandardMaterial color="#36383d" roughness={0.65} metalness={0.1} />
      </mesh>
      <mesh geometry={cones}>
        <meshStandardMaterial color="#8a8d95" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh geometry={metal}>
        <meshStandardMaterial color="#a4a7ad" roughness={0.32} metalness={0.8} />
      </mesh>
      <mesh geometry={copper}>
        <meshStandardMaterial color="#cf8352" roughness={0.3} metalness={0.75} />
      </mesh>
    </group>
  );
}
