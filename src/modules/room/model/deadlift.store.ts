import { create } from "zustand";
import type { AvatarLift } from "@/modules/avatar";

export type DeadliftPhase = "setup" | "grind" | "pull" | "lockout" | "lower";

interface DeadliftState {
  phase: DeadliftPhase;
  /** Reps done this set, and the best set so far. */
  reps: number;
  best: number;
  setPhase: (phase: DeadliftPhase) => void;
  finishRep: () => void;
  startSet: () => void;
}

/** The deadlift game's state that the HUD shows (changes a few times per rep). */
export const useDeadliftStore = create<DeadliftState>()((set) => ({
  phase: "setup",
  reps: 0,
  best: 0,
  setPhase: (phase) => set({ phase }),
  finishRep: () => set((s) => ({ reps: s.reps + 1, best: Math.max(s.best, s.reps + 1) })),
  startSet: () => set({ phase: "setup", reps: 0 }),
}));

/**
 * Values that change every frame, shared without re-rendering: the ring's fill
 * (0–1, the HUD draws it), and the lift the avatar follows (depth and where the
 * hands hold the bar).
 */
export const deadliftLive = {
  power: 0,
  lift: { depth: 1, hands: { left: [0, 0, 0], right: [0, 0, 0] } } as AvatarLift,
};

/** The avatar reads the lift through this (a stable ref object). */
export const deadliftLiftRef = { current: deadliftLive.lift as AvatarLift | null };
