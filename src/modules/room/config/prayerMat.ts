import { WALL_SHELVES } from "@/modules/assets";
import type { Vec3 } from "@/shared/three";
import { qiblaFrom } from "../lib/qibla";
import { BED_SHELVES } from "./layout";

/** WHERE THE ROOM IS — change this and the qibla follows. */
export const ROOM_PLACE = { name: "Cape Town", latitude: -33.9249, longitude: 18.4241 };

/**
 * Which way the window wall (-Z) faces, in degrees from true north. 0 = north: the sun
 * goes past this window from right (morning) to left (sunset), as it does looking north
 * from the southern hemisphere.
 */
export const WINDOW_FACES = 0;

/** Degrees clockwise from true north. */
export const QIBLA = qiblaFrom(ROOM_PLACE);

/** Facing it this closely counts (degrees); the mat is then laid exactly right. */
export const QIBLA_TOLERANCE = 5;

/** Folded on the middle shelf, its long side along the wall. */
export const MAT_HOME: { position: Vec3; yaw: number } = {
  position: [BED_SHELVES.x + WALL_SHELVES.depth / 2 + 0.006, WALL_SHELVES.heights[1], BED_SHELVES.z],
  yaw: 0,
};

/** How it's held, from your eyes (metres): looking ahead, and looking down at the floor. */
export const MAT_HELD = {
  ahead: { forward: 0.46, down: 0.42, tilt: 0.4 },
  floor: { forward: 0.27, down: 0.7, tilt: 0.1 },
} as const;

/** How far in front of you it can go (its middle, metres). */
export const MAT_REACH = { min: 1.2, max: 2.8 } as const;

/** Seconds: to your hands or down to the floor, opening, folding up. */
export const MAT_TIME = { move: 0.5, open: 2.8, fold: 2 } as const;
