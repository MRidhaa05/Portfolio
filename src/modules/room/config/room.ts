import type { Viewpoint } from "@/modules/assets";
import type { Bounds, PlayerSpawn } from "@/modules/player";

/**
 * Shell dimensions in metres. The room is open at the front (towards the camera):
 * floor + back, left and right walls.
 */
export const ROOM = {
  width: 12,
  depth: 12,
  height: 3.2,
  wallThickness: 0.14,
  floorThickness: 0.14,
  /** Window in the back wall: left/right edges on X, bottom/top on Y. */
  window: { x0: 1.6, x1: 4.6, y0: 0.9, y1: 2.5 },
} as const;

/** Field of view (degrees) of the overview / close-up camera. */
export const OVERVIEW_FOV = 38;

/** Where the camera rests when nothing is focused. */
export const OVERVIEW: Viewpoint = {
  camera: [3.2, 10.5, 15.5],
  target: [0, 0.6, -0.8],
};

export interface CameraLimits {
  minAzimuthAngle: number;
  maxAzimuthAngle: number;
  minPolarAngle: number;
  maxPolarAngle: number;
  minDistance: number;
  maxDistance: number;
}

/** Orbit limits (radians / metres) for the overview and for close-ups. */
export const CAMERA_LIMITS: Record<"overview" | "focus", CameraLimits> = {
  overview: {
    // All the way round (walls between you and the room fade out), from almost straight
    // down to just above the floor.
    minAzimuthAngle: -Infinity,
    maxAzimuthAngle: Infinity,
    minPolarAngle: 0.12,
    maxPolarAngle: 1.3,
    minDistance: 6,
    maxDistance: 24,
  },

  focus: {
    minAzimuthAngle: -Infinity,
    maxAzimuthAngle: Infinity,
    minPolarAngle: 0.15,
    maxPolarAngle: 1.45,
    minDistance: 0.25,
    maxDistance: 1.6,
  },
};

/** Where you appear when entering first-person mode (feet position + look target). */
export const PLAYER_SPAWN: PlayerSpawn = {
  position: [2.2, 0, 4.4],
  lookAt: [-0.8, 1.1, -3.5],
};

/** The walkable floor: walls on the back/left, floor edges on the front/right. */
export const FLOOR_BOUNDS: Bounds = {
  minX: -ROOM.width / 2,
  maxX: ROOM.width / 2,
  minZ: -ROOM.depth / 2,
  maxZ: ROOM.depth / 2,
};
