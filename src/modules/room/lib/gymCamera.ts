import * as THREE from "three";
import type { Viewpoint } from "@/modules/assets";
import { DEADLIFT } from "../config/deadlift";
import { DUMBBELLS } from "../config/dumbbells";
import { OVERVIEW_FOV, ROOM } from "../config/room";
import { stationOf, type StationPlacement } from "./station";

const GYM = new Set<string>([DEADLIFT.itemId, DUMBBELLS.rackId, DUMBBELLS.benchId]);

/** Whether an item is one you exercise at: there the camera can pull back to show the whole gym. */
export const isGym = (id: string | null) => !!id && GYM.has(id);

/** How far out you can zoom at a gym station (metres), on a wide screen. */
const FURTHEST = 6.5;
/** Tall, narrow screens show less from side to side, so they may go further out (up to this much). */
const NARROW = 1.6;
export const gymMaxDistance = (aspect: number) => FURTHEST * THREE.MathUtils.clamp(1.2 / aspect, 1, NARROW);

/** How close the camera gets to the walls and ceiling (metres), and the lowest it goes. */
const GAP = 0.2;
const LOWEST = 0.25;
/** Across the front-left corner, where the mirror stands: how far out along the diagonal (x = -z) you can go. */
const MIRROR_LINE = (ROOM.width / 2) * Math.SQRT2 - 0.85;

/** How far you can go from `from` in direction `dir` (unit length) before reaching a wall, the ceiling, the floor or the mirror. */
export function roomAlong(from: THREE.Vector3, dir: THREE.Vector3) {
  const [w, d] = [ROOM.width / 2 - GAP, ROOM.depth / 2 - GAP];
  let reach = Infinity;
  // Each plane: how much room is left towards it, and how fast this direction uses it up.
  const plane = (left: number, speed: number) => {
    if (speed > 1e-6) reach = Math.min(reach, Math.max(0, left) / speed);
  };
  plane(w - from.x, dir.x);
  plane(w + from.x, -dir.x);
  plane(d - from.z, dir.z);
  plane(d + from.z, -dir.z);
  plane(ROOM.height - GAP - from.y, dir.y);
  plane(from.y - LOWEST, -dir.y);
  plane(MIRROR_LINE - (from.z - from.x) / Math.SQRT2, (dir.z - dir.x) / Math.SQRT2);
  return reach;
}

/** The dumbbell rack along the left wall: the camera goes over it, not behind it. */
const RACK = { x: -5, z: stationOf(DUMBBELLS.rackId)!.position[2], halfLength: 1, over: 1.4 };
/** Lowest the camera may be above this spot, rising smoothly towards the rack. */
export function lowestAt(x: number, z: number) {
  const near = THREE.MathUtils.smoothstep(RACK.x - x, -0.4, 0.2) * (1 - THREE.MathUtils.smoothstep(Math.abs(z - RACK.z), RACK.halfLength, RACK.halfLength + 0.6));
  return THREE.MathUtils.lerp(LOWEST, RACK.over, near);
}

const WIDEST_FOV = 78;
const half = (degrees: number) => Math.tan(THREE.MathUtils.degToRad(degrees) / 2);
/** The field of view that shows as much from `actual` metres as the normal one does from `wanted`. */
export const widerFov = (wanted: number, actual: number) =>
  Math.min(WIDEST_FOV, THREE.MathUtils.radToDeg(2 * Math.atan((half(OVERVIEW_FOV) * wanted) / Math.max(actual, 0.01))));

/** Over your shoulder: where the camera goes when you scroll back out of your own eyes. */
export function behindView({ position: [x, y, z], facing, posture }: StationPlacement): Viewpoint {
  const [fx, fz] = [Math.sin(facing), Math.cos(facing)];
  const height = y + (posture === "seated" ? 0.95 : 1.15);
  return { camera: [x - fx * 1.9 + fz * 0.5, height + 0.45, z - fz * 1.9 - fx * 0.5], target: [x, height, z] };
}
/** Scrolling in closer than this from there puts you back in your own eyes. */
export const BACK_TO_EYES = 1;
