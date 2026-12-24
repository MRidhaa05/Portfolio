"use client";

import * as THREE from "three";
import { createWoodTexture, palette, useDisposable } from "@/shared/three";

// Brighter than the texture, with a faint glow: little daylight reaches the side walls.
const LIFT = new THREE.Color(1.5, 1.42, 1.34);

/** Oiled walnut for the hi-fi furniture (use it on geometry made with `createParts().board`). */
export function Walnut() {
  const grain = useDisposable(() => createWoodTexture({ base: palette.walnut, grain: palette.walnutGrain, seed: 52, density: 90, repeat: [1, 1] }));
  return <meshStandardMaterial map={grain} color={LIFT} emissive="#1c0f07" roughness={0.5} metalness={0.05} />;
}
