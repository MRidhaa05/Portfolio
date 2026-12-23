import * as THREE from "three";
import { NOTEBOOK } from "@/modules/assets";

/**
 * Where his hands are on the notebook, in the notebook's own space (x right, y up the page,
 * z towards the reader). Everything is worked out for the right hand, which turns pages
 * forwards; the left hand is its mirror image and turns them back.
 */
export interface HandPose {
  /** The fingertips. */
  tip: THREE.Vector3;
  /** Which way the palm faces, and the fingers point. */
  palm: THREE.Vector3;
  fingers: THREE.Vector3;
}

export const newHandPose = (): HandPose => ({ tip: new THREE.Vector3(), palm: new THREE.Vector3(0, 0, 1), fingers: new THREE.Vector3(0, 1, 0) });

/** Parts of one turn, as shares of its time: reaching for the edge, then carrying it over. */
export const TURN = { reach: 0.24, carry: 0.48 } as const;
export const CARRIED = TURN.reach + TURN.carry;

/** Wrist to fingertips with the fingers a little bent, and half a hand's thickness (metres). */
const HAND = { length: 0.135, thickness: 0.016 } as const;
/** Where up the page he takes it (0 = the middle). */
const GRIP_Y = -0.045;

const { clamp, lerp } = THREE.MathUtils;
const smooth = (t: number) => t * t * (3 - 2 * t);
const FINGERS = new THREE.Vector3(-0.45, 0.88, 0).normalize();

/** How far over the page (or cover) is at `u` of the turn. */
export const carried = (u: number) => clamp((u - TURN.reach) / TURN.carry, 0, 1);

/** Holding the open book from underneath. Closed (`open` 0) there's only the right half to hold. */
export function cradle(out: HandPose, open: number, side: 1 | -1) {
  const closed = side === 1 ? NOTEBOOK.width * 0.75 : -NOTEBOOK.width * 0.2;
  out.tip.set(lerp(closed, NOTEBOOK.width * 0.62, open), -0.055, -0.045);
  out.palm.set(0, 0, 1);
  out.fingers.copy(FINGERS);
  return out;
}

/** The hand pushing along an edge at (x, z) that has swung round to `angle` (0 = right, π = left). */
export function onEdge(out: HandPose, x: number, z: number, angle: number) {
  // Never quite flat underneath: there's the rest of the book there.
  const a = Math.max(angle, 0.55);
  out.palm.set(-Math.sin(a), 0, Math.cos(a));
  out.tip.set(x, GRIP_Y, z).addScaledVector(out.palm, -0.004 - 0.02 * Math.max(0, 1 - angle));
  out.fingers.copy(FINGERS);
  return out;
}

/** The empty hand's way home after a turn, `v` from 0 to 1: back over the pages and round the edge. */
export function goingHome(out: HandPose, v: number, home: HandPose, scratch: HandPose) {
  const over = smooth(clamp(v / 0.75, 0, 1));
  const angle = lerp(Math.PI - 0.15, 0.2, over);
  const reach = NOTEBOOK.width + 0.045 * Math.sin(over * Math.PI) + 0.02 * over;
  onEdge(scratch, Math.cos(angle) * reach, Math.sin(angle) * reach * 0.75 + 0.012, angle);
  return blend(out, scratch, home, smooth(clamp((v - 0.6) / 0.4, 0, 1)));
}

export function blend(out: HandPose, a: HandPose, b: HandPose, t: number) {
  out.tip.lerpVectors(a.tip, b.tip, t);
  out.palm.lerpVectors(a.palm, b.palm, t).normalize();
  out.fingers.lerpVectors(a.fingers, b.fingers, t).normalize();
  return out;
}

export function copyPose(out: HandPose, from: HandPose) {
  out.tip.copy(from.tip);
  out.palm.copy(from.palm);
  out.fingers.copy(from.fingers);
  return out;
}

/** What the avatar needs: the wrist, the way the fingers point and the way the palm faces. */
export function toWrist(pose: HandPose, mirrored: boolean, wrist: THREE.Vector3, fingers: THREE.Vector3, palm: THREE.Vector3) {
  fingers.copy(pose.fingers);
  palm.copy(pose.palm).addScaledVector(fingers, -pose.palm.dot(fingers)).normalize();
  wrist.copy(pose.tip).addScaledVector(fingers, -HAND.length).addScaledVector(palm, -HAND.thickness);
  if (mirrored) for (const v of [wrist, fingers, palm]) v.x *= -1;
}
