"use client";

import { RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useRef } from "react";
import type * as THREE from "three";
import { createWoodTexture, mergeStatic, palette, useDisposable, type Vec3 } from "@/shared/three";

/**
 * Interior door, closed (metres). Origin = floor under the middle of its back, which goes
 * flat against a wall; the room side faces +Z. The depths clear a 12 mm skirting board.
 */
export const DOOR = {
  /** The door itself, without the frame around it. */
  width: 0.86,
  height: 2.04,
  /** Width of the frame around it. */
  casing: 0.075,
  /** How far the handle sticks out from the wall. */
  handleReach: 0.058,
} as const;

const DEPTH = { panel: 0.015, rail: 0.034, casing: 0.04 } as const;
/** Gap between the door and its frame, and under the door. */
const GAP = 0.004;
const STILE = 0.12;
/** Horizontal rails, floor to top: [bottom edge, height]. The middle one carries the handle. */
const RAILS: [number, number][] = [
  [GAP * 2, 0.2],
  [0.93, 0.14],
  [DOOR.height - GAP - 0.13, 0.13],
];
const HANDLE = { x: DOOR.width / 2 - STILE / 2, y: 1.0 } as const;

/** Walnut two-panel door in a white frame, with a black lever handle and hinges. */
export function Door() {
  const root = useRef<THREE.Group>(null);
  useLayoutEffect(() => (root.current ? mergeStatic(root.current) : undefined), []);
  const upright = useDisposable(() => createWoodTexture({ base: palette.walnut, grain: palette.walnutGrain, seed: 61, density: 26, vertical: true }));
  const across = useDisposable(() => createWoodTexture({ base: palette.walnut, grain: palette.walnutGrain, seed: 62, density: 26 }));
  const { width: W, height: H, casing: C } = DOOR;

  const wood = (key: string, size: Vec3, position: Vec3, map: THREE.Texture) => (
    <mesh key={key} position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial map={map} color={map === upright && key === "panels" ? "#d8d0c8" : "#ffffff"} roughness={0.55} />
    </mesh>
  );
  const frame = (key: string, size: Vec3, position: Vec3) => (
    <mesh key={key} position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#fbf8f2" roughness={0.6} />
    </mesh>
  );
  const metal = <meshStandardMaterial color={palette.metal} roughness={0.35} metalness={0.7} />;

  return (
    <group ref={root}>
      {/* Dark backing: shows as the shadow gap around and under the door */}
      <mesh position={[0, H / 2, 0.0065]}>
        <boxGeometry args={[W, H, 0.013]} />
        <meshStandardMaterial color="#14100d" roughness={1} />
      </mesh>

      {/* Frame */}
      {[-1, 1].map((s) => frame(`side${s}`, [C, H + C, DEPTH.casing], [s * (W / 2 + C / 2), (H + C) / 2, DEPTH.casing / 2]))}
      {frame("head", [W, C, DEPTH.casing], [0, H + C / 2, DEPTH.casing / 2])}

      {/* Door: recessed panels behind the uprights and rails */}
      {wood("panels", [W - STILE * 2, H - GAP * 3, DEPTH.panel], [0, H / 2 + GAP / 2, DEPTH.panel / 2], upright)}
      {[-1, 1].map((s) => wood(`stile${s}`, [STILE, H - GAP * 3, DEPTH.rail], [s * (W / 2 - GAP - STILE / 2), H / 2 + GAP / 2, DEPTH.rail / 2], upright))}
      {RAILS.map(([y, h], i) => wood(`rail${i}`, [W - (STILE + GAP) * 2, h, DEPTH.rail], [0, y + h / 2, DEPTH.rail / 2], across))}

      {/* Lever handle on a round plate, keyhole plate under it */}
      <mesh position={[HANDLE.x, HANDLE.y, DEPTH.rail + 0.004]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.026, 0.026, 0.008, 28]} />
        {metal}
      </mesh>
      <mesh position={[HANDLE.x, HANDLE.y, DEPTH.rail + 0.024]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.009, 0.009, 0.04, 16]} />
        {metal}
      </mesh>
      <RoundedBox args={[0.125, 0.018, 0.014]} radius={0.006} smoothness={3} position={[HANDLE.x - 0.053, HANDLE.y, DOOR.handleReach - 0.007]} castShadow>
        {metal}
      </RoundedBox>
      <mesh position={[HANDLE.x, HANDLE.y - 0.08, DEPTH.rail + 0.003]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.02, 0.02, 0.006, 24]} />
        {metal}
      </mesh>

      {/* Hinges, on the other side */}
      {[0.25, 1.02, 1.8].map((y) => (
        <mesh key={y} position={[-W / 2 + GAP / 2, y, DEPTH.casing + 0.002]}>
          <cylinderGeometry args={[0.006, 0.006, 0.09, 12]} />
          {metal}
        </mesh>
      ))}
    </group>
  );
}
