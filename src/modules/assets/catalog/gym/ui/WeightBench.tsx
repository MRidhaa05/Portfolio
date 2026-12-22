"use client";

import { RoundedBox } from "@react-three/drei";
import { IRON } from "./parts";

/** Flat weight bench, long side along Z. */
export function WeightBench() {
  return (
    <group>
      <RoundedBox args={[0.28, 0.07, 1.2]} radius={0.03} position-y={0.43} castShadow receiveShadow>
        <meshStandardMaterial color="#1c1d21" roughness={0.75} />
      </RoundedBox>
      <mesh position={[0, 0.21, 0]} castShadow>
        <boxGeometry args={[0.06, 0.4, 0.9]} />
        <meshStandardMaterial color={IRON} roughness={0.5} metalness={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.025, s * 0.5]} castShadow>
          <boxGeometry args={[0.5, 0.05, 0.07]} />
          <meshStandardMaterial color={IRON} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
}
