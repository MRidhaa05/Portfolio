"use client";

import { RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useRef } from "react";
import type * as THREE from "three";
import { mergeStatic } from "@/shared/three";
import { dumbbellSize } from "../lib/dumbbell";
import { Dumbbell, IRON } from "./parts";

/** Rack size (metres): long side along X, back against the wall (-Z). */
export const RACK = { width: 2.2, depth: 0.5, height: 0.85 } as const;
/** The pairs on the rack (kg), lightest first. */
export const DUMBBELL_WEIGHTS = [5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30];

const GAP = 0.012; // between the two of a pair
const PAIR_GAP = 0.03; // extra space between pairs
const RAIL_Z = 0.105; // two rails per tier, under the heads of every size
const STEEL = { color: IRON, roughness: 0.45, metalness: 0.5 } as const;

/** Lays out one tier: each weight as a side-by-side pair, centred on the rack. */
function tierLayout(kgs: number[]) {
  const widths = kgs.flatMap((kg) => [dumbbellSize(kg).head, dumbbellSize(kg).head]);
  const total = widths.reduce((a, w) => a + w, 0) + GAP * (widths.length - 1) + PAIR_GAP * (kgs.length - 1);
  let x = -total / 2;
  return widths.map((w, i) => {
    const centre = x + w / 2;
    x += w + GAP + (i % 2 === 1 ? PAIR_GAP : 0);
    return { kg: kgs[Math.floor(i / 2)], x: centre, key: i };
  });
}

/**
 * Commercial two-tier dumbbell rack: pairs from 5 to 30 kg lying front-to-back on
 * twin rails (light ones on top, heavy ones below), in a black steel A-frame.
 */
export function DumbbellRack() {
  // Dozens of small static parts: bake them into a handful of draw calls once built.
  const root = useRef<THREE.Group>(null);
  useLayoutEffect(() => (root.current ? mergeStatic(root.current) : undefined), []);
  const tiers = [
    { y: 0.78, z: -0.07, kgs: DUMBBELL_WEIGHTS.slice(0, 5) },
    { y: 0.4, z: 0.08, kgs: DUMBBELL_WEIGHTS.slice(5) },
  ];
  return (
    <group ref={root}>
      {/* A-frame ends */}
      {[-1, 1].map((s) => (
        <group key={s} position-x={s * (RACK.width / 2 - 0.03)}>
          <mesh position={[0, RACK.height / 2, 0.09]} rotation-x={-0.27} castShadow>
            <boxGeometry args={[0.05, RACK.height + 0.04, 0.05]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
          <mesh position={[0, RACK.height / 2, -0.13]} rotation-x={0.27} castShadow>
            <boxGeometry args={[0.05, RACK.height + 0.04, 0.05]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
          {/* Floor foot */}
          <RoundedBox args={[0.06, 0.03, RACK.depth]} radius={0.006} position={[0, 0.015, -0.02]} castShadow receiveShadow>
            <meshStandardMaterial {...STEEL} />
          </RoundedBox>
        </group>
      ))}
      {tiers.map((tier) => (
        <group key={tier.y} position={[0, tier.y, tier.z]} rotation-x={0.1}>
          {/* Twin rails the heads rest on */}
          {[-1, 1].map((s) => (
            <RoundedBox key={s} args={[RACK.width - 0.02, 0.03, 0.04]} radius={0.006} position={[0, -0.015, s * RAIL_Z]} castShadow receiveShadow>
              <meshStandardMaterial {...STEEL} />
            </RoundedBox>
          ))}
          {/* Dumbbells lie front to back, so you see the numbers on their ends */}
          {tierLayout(tier.kgs).map(({ kg, x, key }) => (
            <group key={key} position-x={x} rotation-y={Math.PI / 2}>
              <Dumbbell kg={kg} position={[0, 0, 0]} />
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
