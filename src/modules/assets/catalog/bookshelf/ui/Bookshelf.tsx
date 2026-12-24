"use client";

import * as THREE from "three";
import { createWoodTexture, palette, useDisposable } from "@/shared/three";
import { createShelfBrass, createShelfWood } from "../lib/geometry";

const LIFT = new THREE.Color(1.45, 1.4, 1.35);

/**
 * Walnut bookcase: crown moulding, planked back, three open shelves and a cupboard
 * underneath. Two meshes in all; the books are put on it by whoever places it.
 */
export function Bookshelf() {
  const wood = useDisposable(createShelfWood);
  const brass = useDisposable(createShelfBrass);
  const grain = useDisposable(() => createWoodTexture({ base: palette.walnut, grain: palette.walnutGrain, seed: 12, density: 90, repeat: [1, 1] }));
  return (
    <group>
      <mesh geometry={wood} castShadow receiveShadow>
        {/* Brighter than the print, with a faint glow: no lamp reaches inside the shelves. (An emissive map would cost another shader.) */}
        <meshStandardMaterial map={grain} color={LIFT} emissive="#1c0f07" roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh geometry={brass} castShadow>
        <meshStandardMaterial color="#b08d4a" roughness={0.3} metalness={0.85} />
      </mesh>
    </group>
  );
}
