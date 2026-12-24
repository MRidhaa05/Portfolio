import type { Box3 } from "three";
import type { Bounds } from "@/modules/player";

/** Floor coverings up to this high can lie under a mat (metres). */
const FLAT = 0.03;
/** Things hanging higher than this are out of the way of someone praying. */
const HEADROOM = 1.9;

export interface MatArea {
  x: number;
  z: number;
  /** Turned about Y (radians). */
  yaw: number;
  width: number;
  length: number;
}

/**
 * Is there free floor for a mat here? Returns the height of what it would lie on (the
 * floor, or a rug), or null if something is in the way or it would go through a wall.
 */
export function floorForMat(area: MatArea, boxes: Iterable<Box3>, bounds: Bounds): number | null {
  const { x, z, yaw } = area;
  const w = area.width / 2;
  const l = area.length / 2;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  // Half the room it takes up along the world's axes.
  const ex = Math.abs(cos) * w + Math.abs(sin) * l;
  const ez = Math.abs(sin) * w + Math.abs(cos) * l;
  if (x - ex < bounds.minX || x + ex > bounds.maxX || z - ez < bounds.minZ || z + ez > bounds.maxZ) return null;

  let floor = 0;
  for (const { min, max } of boxes) {
    if (min.y > HEADROOM) continue;
    const dx = (min.x + max.x) / 2 - x;
    const dz = (min.z + max.z) / 2 - z;
    const hx = (max.x - min.x) / 2;
    const hz = (max.z - min.z) / 2;
    if (Math.abs(dx) >= ex + hx || Math.abs(dz) >= ez + hz) continue;
    // …and along the mat's own axes.
    if (Math.abs(dx * cos - dz * sin) >= w + hx * Math.abs(cos) + hz * Math.abs(sin)) continue;
    if (Math.abs(dx * sin + dz * cos) >= l + hx * Math.abs(sin) + hz * Math.abs(cos)) continue;
    if (max.y > FLAT) return null;
    floor = Math.max(floor, max.y);
  }
  return floor;
}
