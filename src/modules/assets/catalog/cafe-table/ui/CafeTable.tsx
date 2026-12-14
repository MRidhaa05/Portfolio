"use client";

import { createWoodTexture, palette, useDisposable } from "@/shared/three";

/** Height of the table top (metres) — a comfortable seated height for a board game. */
export const CAFE_TABLE_HEIGHT = 0.66;
// Wide enough that the corners of the 56 cm chess board stay on the table.
const TOP_RADIUS = 0.42;
const TOP_THICKNESS = 0.03;

/** Small round café table: walnut top on a black pedestal. Seats two for chess. */
export function CafeTable() {
  const walnut = useDisposable(() =>
    createWoodTexture({ base: palette.walnut, grain: palette.walnutGrain, seed: 21, density: 28 }),
  );
  return (
    <group>
      <mesh position-y={CAFE_TABLE_HEIGHT - TOP_THICKNESS / 2} castShadow receiveShadow>
        <cylinderGeometry args={[TOP_RADIUS, TOP_RADIUS - 0.005, TOP_THICKNESS, 64]} />
        <meshStandardMaterial map={walnut} roughness={0.45} />
      </mesh>
      <mesh position-y={(CAFE_TABLE_HEIGHT - TOP_THICKNESS) / 2} castShadow>
        <cylinderGeometry args={[0.03, 0.035, CAFE_TABLE_HEIGHT - TOP_THICKNESS, 20]} />
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.6} />
      </mesh>
      <mesh position-y={0.01} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.23, 0.02, 40]} />
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.6} />
      </mesh>
    </group>
  );
}
