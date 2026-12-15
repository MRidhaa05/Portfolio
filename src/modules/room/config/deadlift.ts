/**
 * The deadlift mini-game on the gym's platform (all lengths in metres, in the
 * platform's own space; +z is where the camera looks from).
 */
export const DEADLIFT = {
  /** Layout id of the platform. */
  itemId: "deadlift",
  /** Top of the platform above the room floor (item at 1 cm + 5 cm platform). */
  floor: 0.06,
  /** The bar lies along X, this far in front of the platform's middle (over your mid-foot). */
  barZ: 0.15,
  /** Where you stand: just behind the bar, facing +z. */
  standZ: 0.09,
  /** Bar centre above the platform: resting on its plates, and at lockout (by the hips). */
  barRest: 0.225,
  barLockout: 0.8,
  /** Hands: half the grip width (just outside the legs). The avatar closes its fists round the bar. */
  grip: 0.24,
  /** Weight on the bar: first rep, and how much each rep adds. */
  startKg: 60,
  kgPerRep: 10,
  /** Seconds: getting set up, pulling (plus a bit per rep), holding lockout, lowering. */
  setupTime: 0.9,
  pullTime: 1.1,
  pullTimePerRep: 0.08,
  lockoutTime: 0.7,
  lowerTime: 0.9,
} as const;

/** How much one press of Space fills the ring for rep `r` (0-based): less every rep. */
export const pressGain = (r: number) => 0.12 * 0.93 ** r;
/** How fast the ring drains (per second) for rep `r`: faster every rep. */
export const drainRate = (r: number) => 0.15 + 0.05 * r;
/** Weight on the bar for rep `r`. */
export const barKg = (r: number) => DEADLIFT.startKg + DEADLIFT.kgPerRep * r;
