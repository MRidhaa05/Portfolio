import type { AvatarHands } from "@/modules/avatar";
import { create } from "zustand";

/**
 * The prayer mat. `home`: folded on its table. `carried`: in your hands. `laid`: on the
 * floor (it opens once it's there). `folding`: being folded up, then it's carried again.
 */
export type MatPhase = "home" | "carried" | "laid" | "folding";

/** Where the open mat lies: the middle of it, turned about Y with its head towards the qibla. */
export interface MatSpot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** While you carry it: how it stands with laying it down here. */
export interface MatGuide {
  /** Degrees to turn to face the qibla, right is positive. */
  turn: number;
  facing: boolean;
  /** Free floor where you're looking. */
  clear: boolean;
}

interface PrayerMatState {
  phase: MatPhase;
  spot: MatSpot | null;
  guide: MatGuide;
  take: () => void;
  putBack: () => void;
  /** Lay it down (only when facing the qibla with room for it). */
  lay: (spot: MatSpot) => void;
  foldUp: () => void;
  folded: () => void;
  setGuide: (guide: MatGuide) => void;
  /** You stopped walking around: nothing stays in your hands. */
  letGo: () => void;
}

export const usePrayerMatStore = create<PrayerMatState>()((set) => ({
  phase: "home",
  spot: null,
  guide: { turn: 0, facing: false, clear: false },
  take: () => set((s) => (s.phase === "home" ? { phase: "carried" } : s)),
  putBack: () => set((s) => (s.phase === "carried" ? { phase: "home" } : s)),
  lay: (spot) => set((s) => (s.phase === "carried" && s.guide.facing && s.guide.clear ? { phase: "laid", spot } : s)),
  foldUp: () => set((s) => (s.phase === "laid" ? { phase: "folding" } : s)),
  folded: () => set((s) => (s.phase === "folding" ? { phase: "carried", spot: null } : s)),
  setGuide: (guide) =>
    set((s) => (s.guide.turn === guide.turn && s.guide.facing === guide.facing && s.guide.clear === guide.clear ? s : { guide })),
  letGo: () => set((s) => (s.phase === "carried" ? { phase: "home" } : s.phase === "folding" ? { phase: "laid" } : s)),
}));

/** The way you face (degrees from north), written every frame while you carry the mat; the compass reads it. */
export const matHeading = { current: 0 };

/** Where your hands hold the mat, written every frame while you walk around. */
export const matHands: AvatarHands & { carrying: boolean; left: [number, number, number]; right: [number, number, number]; aims: NonNullable<AvatarHands["aims"]> } = {
  carrying: false,
  left: [0, 0, 0],
  right: [0, 0, 0],
  aims: { left: { fingers: [0, 0, -1], palm: [0, 1, 0] }, right: { fingers: [0, 0, -1], palm: [0, 1, 0] } },
};
