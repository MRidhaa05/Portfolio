/**
 * Human gait, from clinical gait-analysis averages (joint angles over one gait
 * cycle, 0 = heel strike of that leg, 1 = its next heel strike).
 *
 * Walking: stance ≈ 0–0.6 (foot on the ground), swing ≈ 0.6–1. The knee flexes a
 * little to absorb heel strike (~15°), peaks ~60° in swing; the ankle rolls the foot
 * heel → toe and pushes off (~-20°) at toe-off.
 * Running: stance ≈ 0–0.38 then a flight phase; deeper knee bend in both stance
 * (~40°, absorbing the landing) and swing (~95°), more hip flexion.
 *
 * Angles are in degrees: hip + = flexion (thigh forward), knee + = flexion,
 * ankle + = dorsiflexion (toes up), relative to the parent segment.
 */

type Keys = readonly (readonly [phase: number, degrees: number])[];

const WALK = {
  hip: [[0, 24], [0.12, 20], [0.3, 6], [0.5, -10], [0.62, -4], [0.75, 18], [0.88, 27], [1, 24]],
  knee: [[0, 4], [0.14, 17], [0.3, 8], [0.45, 4], [0.6, 36], [0.72, 60], [0.85, 32], [0.96, 6], [1, 4]],
  ankle: [[0, 0], [0.07, -6], [0.3, 6], [0.48, 10], [0.6, -14], [0.66, -18], [0.78, -2], [0.9, 2], [1, 0]],
} as const satisfies Record<string, Keys>;

const RUN = {
  hip: [[0, 32], [0.15, 14], [0.32, -10], [0.45, -6], [0.62, 22], [0.82, 46], [0.93, 40], [1, 32]],
  knee: [[0, 20], [0.14, 40], [0.32, 18], [0.48, 70], [0.62, 98], [0.78, 70], [0.92, 26], [1, 20]],
  ankle: [[0, 4], [0.14, 18], [0.32, -24], [0.45, -16], [0.65, 4], [0.85, 8], [1, 4]],
} as const satisfies Record<string, Keys>;

const DEG = Math.PI / 180;

/** Periodic Catmull-Rom interpolation of keyframes at `phase` (0–1). */
function sample(keys: Keys, phase: number): number {
  const p = phase - Math.floor(phase);
  const n = keys.length - 1; // last key repeats the first (phase 1 = 0)
  let i = 0;
  while (i < n - 1 && keys[i + 1][0] <= p) i++;
  const at = (k: number) => {
    const wrapped = ((k % n) + n) % n;
    const turns = Math.floor(k / n);
    return { t: keys[wrapped][0] + turns, v: keys[wrapped][1] };
  };
  const k0 = at(i - 1);
  const k1 = at(i);
  const k2 = at(i + 1);
  const k3 = at(i + 2);
  const span = k2.t - k1.t;
  const u = span > 0 ? (p - k1.t) / span : 0;
  // Tangents scaled to the span (non-uniform Catmull-Rom).
  const m1 = ((k2.v - k0.v) / (k2.t - k0.t)) * span;
  const m2 = ((k3.v - k1.v) / (k3.t - k1.t)) * span;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * k1.v + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * k2.v + (u3 - u2) * m2;
}

export interface LegAngles {
  /** Radians, + = flexion. */
  hip: number;
  knee: number;
  /** Radians, + = toes up. */
  ankle: number;
}

/** Joint angles of one leg at `phase` of its gait cycle, blending walk → run (0–1). */
export function legAngles(phase: number, run: number, out: LegAngles): LegAngles {
  const mix = (a: number, b: number) => (a + (b - a) * run) * DEG;
  out.hip = mix(sample(WALK.hip, phase), sample(RUN.hip, phase));
  out.knee = mix(sample(WALK.knee, phase), sample(RUN.knee, phase));
  out.ankle = mix(sample(WALK.ankle, phase), sample(RUN.ankle, phase));
  return out;
}

/**
 * Stride length (one full cycle = two steps) in metres for a speed in m/s, fitted to
 * measured human data: ~1.5 m at a 1.4 m/s stroll, ~2 m brisk, ~3 m running at 4.5 m/s.
 */
export function strideLength(speed: number): number {
  return Math.min(3.2, Math.max(1.2, 0.9 + 0.47 * speed));
}
