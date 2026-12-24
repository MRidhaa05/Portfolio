"use client";

import { useDisposable } from "@/shared/three";
import { Walnut } from "../../../lib/walnut";
import { createCabinetBrass, createCabinetWood, createRecords, createSpineTexture } from "../lib/cabinet";
import { AMP, TURNTABLE } from "../lib/dimensions";
import { Amplifier } from "./Amplifier";
import { Turntable } from "./Turntable";

/**
 * Walnut hi-fi console: slatted sliding doors either side of a bay full of records,
 * with a turntable and an amplifier on top. Origin = floor, centre.
 */
export function MediaConsole() {
  const wood = useDisposable(createCabinetWood);
  const brass = useDisposable(createCabinetBrass);
  const records = useDisposable(createRecords);
  const spines = useDisposable(createSpineTexture);
  return (
    <group>
      <mesh geometry={wood} castShadow receiveShadow>
        <Walnut />
      </mesh>
      <mesh geometry={brass} castShadow>
        <meshStandardMaterial color="#b08d4a" roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh geometry={records} receiveShadow>
        <meshStandardMaterial map={spines} color="#ffffff" roughness={0.7} />
      </mesh>
      <group position={TURNTABLE.position}>
        <Turntable />
      </group>
      <group position={AMP.position}>
        <Amplifier />
      </group>
    </group>
  );
}
