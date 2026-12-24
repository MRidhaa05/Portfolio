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
  /** Resting quietly at these angles (e.g. folded on a table) instead of working a keyboard. */
  aims?: { left: AvatarHandAim; right: AvatarHandAim };
  /** Holding something while standing or walking (otherwise the hands only rest there when seated). */
  carrying?: boolean;
}

/** Standing (walking, jumping…) or sitting on a chair. */
export type AvatarPosture = "standing" | "seated";

/**
 * One thing for the right hand to pick up, carry and put down (e.g. a chess piece). All
 * points are world space, and mean the spot the fingertips close on.
 */
export interface HandStep {
  /** Where it is, and where it goes. */
  from: (out: THREE.Vector3) => THREE.Vector3;
  to: (out: THREE.Vector3) => THREE.Vector3;
  /** Lowest height the grip may cross at while carrying, so the thing clears whatever stands in between. */
  over: number;
  /** Lowest height the empty fingertips may come and go at. */
  above: number;
  /** Half its thickness at the grip, and at its widest above that, along a horizontal direction. */
  half: (x: number, z: number) => number;
  widest: (x: number, z: number) => number;
  /** For something flat (a horse's head): the horizontal direction it is thin in. */
  thin?: readonly [number, number];
  /** Room between a point and the nearest other thing standing there (metres; below 0 = inside it). */
  room?: (x: number, y: number, z: number) => number;
  /** Called every frame while it's held: put it where the fingertips are. */
  hold: (at: THREE.Vector3) => void;
  /** The fingers have closed on it / let go of it. */
  taken?: () => void;
  placed?: () => void;
}

/** A gesture for the right hand: one or more things moved, one after the other. */
export interface AvatarReach {
  steps: HandStep[];
  /** The gesture has begun (the character is there and saw it). */
  begun?: () => void;
  /** Everything has been put down (the hand may still be on its way home). */
  done: () => void;
}
