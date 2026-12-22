import type * as THREE from "three";

/** Live animation input for the avatar, written every frame by whoever drives it. */
export interface AvatarMotion {
  /** Advances with distance walked (radians). */
  walkPhase: number;
  /** 0 = standing still, 1 = full run. */
  stride: number;
  /** Camera pitch in radians (negative = looking down). First person only. */
  pitch: number;
  grounded: boolean;
  /** 0 = standing, 1 = crouched (the player holds the crouch key). */
  crouch?: number;
  /**
   * The body's true velocity in world space (m/s), if the driver knows it. Used by the
   * ragdoll layer; otherwise it is measured from how the avatar moves.
   */
  velocity?: { x: number; y: number; z: number };
}

export type AvatarView = "thirdPerson" | "firstPerson";

/** World positions for the wrists to rest at, e.g. on a keyboard and mouse. */
/**
 * A deadlift in progress, updated every frame by whoever runs it: `depth` 1 = bar on the
 * floor (hips back, knees bent, back flat, arms long), 0 = standing tall at lockout;
 * `hands` = where the wrists hold the bar (world space; mutate it as the bar moves).
 */
export interface AvatarLift {
  depth: number;
  hands: { left: [number, number, number]; right: [number, number, number] };
  /**
   * Optional hand angle per side (e.g. holding dumbbells): world directions the fingers
   * point and the palm faces. Without it the hands take an overhand grip on a bar.
   */
  grip?: { left: AvatarHandAim; right: AvatarHandAim };
  /** Written back by the avatar every frame: its shoulder joints (world), so the lift can aim the hands. */
  shoulders?: { left: [number, number, number]; right: [number, number, number] };
}

export interface AvatarHandAim {
  fingers: [number, number, number];
  palm: [number, number, number];
}

export interface AvatarHands {
  left?: readonly [number, number, number];
  right?: readonly [number, number, number];
}

/** Standing (walking, jumping…) or sitting on a chair. */
export type AvatarPosture = "standing" | "seated";

/**
 * A one-off "reach for something" gesture for the right hand, e.g. picking up
 * a chess piece and carrying it to another square. Times are in seconds.
 */
export interface AvatarReach {
  /** `performance.now() / 1000` when the gesture started. */
  start: number;
  /** Time to reach the object (it waits this long before it starts moving). */
  reachTime: number;
  /** Time the hand follows the object while it moves. */
  carryTime: number;
  /** Time to let go and return to the normal pose. */
  releaseTime: number;
  /** Writes the object's current world position into `out`; returns false if it no longer exists. */
  target: (out: THREE.Vector3) => boolean;
}
