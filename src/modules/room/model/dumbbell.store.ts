import { create } from "zustand";
import type { AvatarLift } from "@/modules/avatar";
import type { DumbbellExercise } from "../config/dumbbells";

/** `pick` = choosing weight / exercise / position; the rest are the steps of each rep. */
export type DumbbellPhase = "pick" | "setup" | "grind" | "lift" | "top" | "lower";

interface DumbbellState {
  phase: DumbbellPhase;
  kg: number;
  exercise: DumbbellExercise;
  seated: boolean;
  reps: number;
  /** Best set per exercise and weight, e.g. "curl@12.5". */
  best: Record<string, number>;
  choose: (choice: Partial<Pick<DumbbellState, "kg" | "exercise" | "seated">>) => void;
  setPhase: (phase: DumbbellPhase) => void;
  start: () => void;
  finishRep: () => void;
  stop: () => void;
}

export const bestKey = (exercise: DumbbellExercise, kg: number) => `${exercise}@${kg}`;

/** The dumbbell game's state that the HUD shows. */
export const useDumbbellStore = create<DumbbellState>()((set) => ({
  phase: "pick",
  kg: 10,
  exercise: "curl",
  seated: false,
  reps: 0,
  best: {},
  choose: (choice) => set(choice),
  setPhase: (phase) => set({ phase }),
  start: () => set({ phase: "setup", reps: 0 }),
  finishRep: () =>
    set((s) => {
      const key = bestKey(s.exercise, s.kg);
      return { reps: s.reps + 1, best: { ...s.best, [key]: Math.max(s.best[key] ?? 0, s.reps + 1) } };
    }),
  stop: () => set({ phase: "pick", reps: 0 }),
}));

/** Per-frame values shared without re-rendering: the ring's fill and the lift the avatar follows. */
export const dumbbellLive = {
  power: 0,
  lift: {
    depth: 0,
    hands: { left: [0, 0, 0], right: [0, 0, 0] },
    grip: { left: { fingers: [0, -1, 0], palm: [0, 0, 1] }, right: { fingers: [0, -1, 0], palm: [0, 0, 1] } },
    shoulders: { left: [0, 0, 0], right: [0, 0, 0] },
  } as Required<AvatarLift>,
};

/** The avatar reads the lift through this; null while picking (normal standing pose). */
export const dumbbellLiftRef = { current: null as AvatarLift | null };
