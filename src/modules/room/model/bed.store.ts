import { create } from "zustand";

/**
 * Making the bed — an optional thing to do once you're up. You wake to a messy bed;
 * straighten the duvet, then walk round and tuck in each corner (0 foot −Z, 1 foot +Z,
 * 2 head −Z, 3 head +Z, bed space). Back to messy whenever you go back to bed.
 */
interface BedState {
  spread: boolean;
  tucked: [boolean, boolean, boolean, boolean];
  straighten: () => void;
  tuck: (corner: number) => void;
  messUp: () => void;
}

const UNTUCKED: BedState["tucked"] = [false, false, false, false];

export const useBedStore = create<BedState>()((set) => ({
  spread: false,
  tucked: UNTUCKED,
  straighten: () => set({ spread: true }),
  tuck: (corner) =>
    set((s) => (s.spread ? { tucked: s.tucked.map((t, i) => t || i === corner) as BedState["tucked"] } : s)),
  messUp: () => set({ spread: false, tucked: UNTUCKED }),
}));

export const bedIsMade = (s: Pick<BedState, "spread" | "tucked">) => s.spread && s.tucked.every(Boolean);
