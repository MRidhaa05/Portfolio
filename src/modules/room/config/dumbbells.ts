/**
 * The dumbbell mini-game at the rack (or sitting on the bench). Same idea as the
 * deadlift: mash Space to fill the ring, then the rep plays — harder every rep,
 * and harder still with heavier dumbbells.
 */
export type DumbbellExercise = "curl" | "hammer" | "press" | "lateral";

export const DUMBBELL_EXERCISES: { id: DumbbellExercise; name: string; detail: string; difficulty: number }[] = [
  { id: "curl", name: "Bicep curls", detail: "Palms up, elbows tucked", difficulty: 1 },
  { id: "hammer", name: "Hammer curls", detail: "Palms facing in", difficulty: 0.95 },
  { id: "press", name: "Shoulder press", detail: "From the shoulders to overhead", difficulty: 1.1 },
  { id: "lateral", name: "Lateral raises", detail: "Arms out to the sides", difficulty: 1.2 },
];

export const DUMBBELLS = {
  /** Layout ids: the rack (standing) and the bench (seated). */
  rackId: "dumbbells",
  benchId: "bench",
  /** Seconds: picking them up, the lift (plus a bit per rep), the squeeze at the top, lowering. */
  setupTime: 0.9,
  liftTime: 0.75,
  liftTimePerRep: 0.06,
  topTime: 0.3,
  lowerTime: 0.75,
} as const;

const exercise = (id: DumbbellExercise) => DUMBBELL_EXERCISES.find((e) => e.id === id)!;
/** How heavy `kg` feels: 1 at 5 kg, ~2.2 at 30 kg. */
const load = (kg: number, id: DumbbellExercise) => (0.75 + kg / 25) * exercise(id).difficulty;

/** How much one press of Space fills the ring for rep `r` (0-based). */
export const pressGain = (r: number, kg: number, id: DumbbellExercise) => (0.14 * 0.93 ** r) / Math.sqrt(load(kg, id));
/** How fast the ring drains (per second) for rep `r`. */
export const drainRate = (r: number, kg: number, id: DumbbellExercise) => (0.12 + 0.045 * r) * load(kg, id);
