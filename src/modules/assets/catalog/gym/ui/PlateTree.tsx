"use client";

import { RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useRef } from "react";
import type * as THREE from "three";
import { mergeStatic } from "@/shared/three";
import { PLATES, type PlateKg } from "../lib/plates";
import { IRON } from "./parts";
import { Plate } from "./Plate";

/** Plate tree size (metres): a post with six horns, bumpers low and change plates on top. */
export const PLATE_TREE = { width: 0.8, depth: 0.8, height: 1.3 } as const;

const STEEL = { color: IRON, roughness: 0.45, metalness: 0.5 } as const;
const HORN = { length: 0.22, radius: 0.025, tilt: 0.14 } as const;
const POST = 0.07;

/**
 * Horns and what's on them. Heavy bumpers hang low on two sides, the lighter bumpers
 * higher on the other two (so they clear the ones below), change plates at the top.
 * `turn` = which way the horn points (radians about Y, 0 = +X).
 */
const HORNS: { y: number; turn: number; plates: PlateKg[] }[] = [
  { y: 0.3, turn: 0, plates: [25, 25] },
  { y: 0.3, turn: Math.PI, plates: [20, 20] },
  { y: 0.82, turn: Math.PI / 2, plates: [15, 15] },
  { y: 0.82, turn: -Math.PI / 2, plates: [10, 10] },
  { y: 1.17, turn: 0, plates: [5, 5] },
  { y: 1.17, turn: Math.PI, plates: [2.5, 2.5] },
];

/** A black steel plate tree loaded with colour-coded bumper plates. */
export function PlateTree() {
  // Dozens of small static parts: bake them into a handful of draw calls once built.
  const root = useRef<THREE.Group>(null);
  useLayoutEffect(() => (root.current ? mergeStatic(root.current) : undefined), []);
  return (
    <group ref={root}>
      {/* Cross-shaped base */}
      {[0, Math.PI / 2].map((r) => (
        <RoundedBox key={r} args={[0.62, 0.04, 0.08]} radius={0.008} position-y={0.02} rotation-y={r} castShadow receiveShadow>
          <meshStandardMaterial {...STEEL} />
        </RoundedBox>
      ))}
      {/* Post with a cap */}
      <RoundedBox args={[POST, PLATE_TREE.height - 0.04, POST]} radius={0.006} position-y={PLATE_TREE.height / 2} castShadow receiveShadow>
        <meshStandardMaterial {...STEEL} />
      </RoundedBox>
      {HORNS.map((horn) => {
        let along = POST / 2 + 0.012;
        return (
          <group key={`${horn.y}${horn.turn}`} position-y={horn.y} rotation-y={-horn.turn}>
            {/* Horn: tilted up a little so plates can't slide off */}
            <group rotation-z={HORN.tilt}>
              <mesh position-x={POST / 2 + HORN.length / 2} rotation-z={Math.PI / 2} castShadow>
                <cylinderGeometry args={[HORN.radius, HORN.radius, HORN.length, 16]} />
                <meshStandardMaterial color="#b8bcc4" roughness={0.3} metalness={0.9} />
              </mesh>
              {horn.plates.map((kg, i) => {
                const t = PLATES[kg].thickness;
                const x = along + t / 2;
                along += t + 0.002;
                // Plates hang from the top of the horn: their hole rests on it.
                return (
                  <group key={i} position={[x, HORN.radius - 0.026, 0]}>
                    <Plate kg={kg} />
                  </group>
                );
              })}
            </group>
          </group>
        );
      })}
    </group>
  );
}
