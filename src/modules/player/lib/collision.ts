import type { Bounds, Collider } from "../model/types";

/** Mutable 3D point: x/z on the floor plane, y = feet height. */
export interface Point {
  x: number;
  y: number;
  z: number;
}

/**
 * Pushes a circle (the player's feet) out of every box it overlaps, but only
 * boxes whose top is above the player's feet — you can stand on things.
 */
export function resolveHorizontal(p: Point, radius: number, colliders: Collider[], stepHeight: number) {
  for (const c of colliders) {
    if (p.y >= c.top - stepHeight || p.y + 1.8 <= c.bottom) continue;
    const closestX = Math.max(c.minX, Math.min(p.x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(p.z, c.maxZ));
    const dx = p.x - closestX;
    const dz = p.z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq >= radius * radius) continue;

    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      p.x = closestX + (dx / dist) * radius;
      p.z = closestZ + (dz / dist) * radius;
    } else {
      // Centre is inside the box: push out through the nearest face.
      const pushes = [
        { axis: "x" as const, value: c.minX - radius, d: p.x - c.minX },
        { axis: "x" as const, value: c.maxX + radius, d: c.maxX - p.x },
        { axis: "z" as const, value: c.minZ - radius, d: p.z - c.minZ },
        { axis: "z" as const, value: c.maxZ + radius, d: c.maxZ - p.z },
      ];
      const nearest = pushes.reduce((a, b) => (b.d < a.d ? b : a));
      p[nearest.axis] = nearest.value;
    }
  }
}

export function clampToBounds(p: Point, radius: number, b: Bounds) {
  p.x = Math.min(b.maxX - radius, Math.max(b.minX + radius, p.x));
  p.z = Math.min(b.maxZ - radius, Math.max(b.minZ + radius, p.z));
}

/**
 * Height of the highest surface under the player that they're at or above
 * (floor = 0). Uses a slightly smaller footprint so you slide off edges.
 */
export function groundHeightAt(p: Point, radius: number, colliders: Collider[], stepHeight: number) {
  let ground = 0;
  const r = radius * 0.5;
  for (const c of colliders) {
    const overlaps = p.x + r > c.minX && p.x - r < c.maxX && p.z + r > c.minZ && p.z - r < c.maxZ;
    if (overlaps && p.y >= c.top - stepHeight && c.top > ground) ground = c.top;
  }
  return ground;
}
