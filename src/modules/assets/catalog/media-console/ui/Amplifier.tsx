"use client";

import { useDisposable } from "@/shared/three";
import { createAmpBlack, createAmpMetal, createMeterTexture, METERS } from "../lib/amplifier";

/** Stereo amplifier: a brushed metal front with knobs and two lit meters. */
export function Amplifier() {
  const metal = useDisposable(createAmpMetal);
  const black = useDisposable(createAmpBlack);
  const meters = useDisposable(createMeterTexture);
  return (
    <group>
      <mesh geometry={black} castShadow>
        <meshStandardMaterial color="#232428" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh geometry={metal} castShadow>
        <meshStandardMaterial color="#b9bbc0" roughness={0.36} metalness={0.7} />
      </mesh>
      <mesh position={[METERS.x, METERS.y, METERS.z]}>
        <planeGeometry args={[METERS.width, METERS.height]} />
        <meshBasicMaterial map={meters} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}
