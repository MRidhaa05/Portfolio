import { BED } from "@/modules/assets";
import type { PlayerSpawn } from "@/modules/player";
import { BED_PLACE } from "./layout";

/**
 * The wake-up intro (seconds since it started): eyes blink open, the duvet is thrown
 * off, you sit up and swing round to the edge of the bed, then get the "Get up" prompt.
 */
export const WAKE = {
  /** Eyes fully open (the blinking happens before this). */
  eyesOpen: 4.4,
  blanket: [4.5, 6.3],
  /** Sit up in bed, still facing the foot of it. */
  sitUp: [6.0, 7.4],
  /** Swing round to sit on the edge, feet on the floor. */
  swing: [7.3, 9.0],
  prompt: 9.1,
} as const;

const headEnd = BED_PLACE.x - BED.length / 2;
const side = BED_PLACE.z + BED.width / 2;

/** Where your avatar's feet/origin are in each pose (the avatar is 1.6 m to the eyes). */
export const BED_POSES = {
  // Lying on your back, head on the pillow (feet towards +X), face up.
  lying: [headEnd + 0.32 + 1.6, BED.mattressTop + 0.12, BED_PLACE.z] as const,
  // Sitting up in bed, legs along it.
  sitUp: [headEnd + 0.95, BED.mattressTop - 0.47, BED_PLACE.z] as const,
  // Sitting on the edge of the bed, feet on the floor.
  edge: [BED_PLACE.x + 0.15, 0.04, side - 0.14] as const,
};

/** Where you stand once you get up: just off the side of the bed, facing the room. */
export const WAKE_SPAWN: PlayerSpawn = {
  position: [BED_PLACE.x + 0.15, 0, side + 0.5],
  lookAt: [0, 1.2, 1.5],
};
