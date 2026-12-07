"use client";

import { RoundedBox } from "@react-three/drei";
import { palette } from "@/shared/three";

/** Seat height (metres). */
export const ARMCHAIR_SEAT = 0.44;

/** Compact lounge armchair: soft upholstery on slim oak legs. You sit facing +Z. */
export function Armchair({ fabric = "#8a9a7b" }: { fabric?: string }) {
  const leg = (x: number, z: number) => (
    <mesh key={`${x}${z}`} position={[x, 0.11, z]} rotation={[z * 0.25, 0, -x * 0.25]} castShadow>
      <cylinderGeometry args={[0.018, 0.013, 0.23, 10]} />
      <meshStandardMaterial color={palette.lightWood} roughness={0.6} />
    </mesh>
  );
  return (
    <group>
      {leg(-0.26, -0.24)}
      {leg(0.26, -0.24)}
      {leg(-0.26, 0.24)}
      {leg(0.26, 0.24)}
      <RoundedBox args={[0.68, 0.12, 0.64]} radius={0.05} position-y={0.29} castShadow receiveShadow>
        <meshStandardMaterial color={fabric} roughness={0.95} />
      </RoundedBox>
      <RoundedBox args={[0.56, 0.1, 0.5]} radius={0.05} position={[0, ARMCHAIR_SEAT - 0.06, 0.04]} castShadow receiveShadow>
        <meshStandardMaterial color={fabric} roughness={0.95} />
      </RoundedBox>
      <RoundedBox args={[0.68, 0.42, 0.14]} radius={0.06} position={[0, 0.55, -0.27]} rotation-x={-0.18} castShadow>
        <meshStandardMaterial color={fabric} roughness={0.95} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.1, 0.24, 0.6]} radius={0.04} position={[s * 0.3, 0.46, 0.01]} castShadow>
          <meshStandardMaterial color={fabric} roughness={0.95} />
        </RoundedBox>
      ))}
    </group>
  );
}
