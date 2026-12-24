import type * as THREE from "three";

/**
 * How far the room's lamps are turned up: 0 off, 1 fully on. The room sets it every frame
 * from the time of day; anywhere else (the lab) they are simply on.
 */
export const lampSwitch = { level: 1 };

/** Makes a lamp shade's material glow while the lamps are on. */
export function glowWithLamps(material: THREE.MeshStandardMaterial, color: string, intensity: number) {
  material.emissive.set(color);
  material.onBeforeRender = () => {
    material.emissiveIntensity = intensity * lampSwitch.level;
  };
}
