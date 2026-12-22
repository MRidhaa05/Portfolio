"use client";

import { createWoodTexture, palette, useDisposable } from "@/shared/three";

export const SIDE_TABLE_HEIGHT = 0.92;
const TOP_RADIUS = 0.32;
const TOP_THICKNESS = 0.025;

/** Minimal round standing-height pedestal table: light oak top, matte black column and foot. */
export function SideTable() {
  const oak = useDisposable(() =>
    createWoodTexture({ base: palette.lightWood, grain: palette.lightWoodGrain, seed: 3, density: 30 }),
  );

  return (
    <group>
      <mesh position-y={SIDE_TABLE_HEIGHT - TOP_THICKNESS / 2} castShadow receiveShadow>
        <cylinderGeometry args={[TOP_RADIUS, TOP_RADIUS - 0.004, TOP_THICKNESS, 64]} />
        <meshStandardMaterial map={oak} roughness={0.5} />
      </mesh>
      <mesh position-y={(SIDE_TABLE_HEIGHT - TOP_THICKNESS) / 2} castShadow>
        <cylinderGeometry args={[0.026, 0.03, SIDE_TABLE_HEIGHT - TOP_THICKNESS, 24]} />
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.6} />
      </mesh>
      <mesh position-y={0.008} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.2, 0.016, 48]} />
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.6} />
      </mesh>
    </group>
  );
}
