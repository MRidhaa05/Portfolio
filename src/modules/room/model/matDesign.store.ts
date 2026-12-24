import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAT_DESIGNS, type MatDesignId } from "@/modules/assets";

interface MatDesignState {
  design: MatDesignId;
  setDesign: (design: MatDesignId) => void;
  /** The next one, and after the last the first again. */
  next: () => void;
}

/** Which pattern the prayer mat has. Saved in this browser (localStorage). */
export const useMatDesignStore = create<MatDesignState>()(
  persist(
    (set) => ({
      design: MAT_DESIGNS[0].id,
      setDesign: (design) => set({ design }),
      next: () => set((s) => ({ design: MAT_DESIGNS[(MAT_DESIGNS.findIndex((d) => d.id === s.design) + 1) % MAT_DESIGNS.length].id })),
    }),
    {
      name: "room-prayer-mat",
      version: 1,
      // A design that no longer exists falls back to the first.
      merge: (saved, current) => {
        const design = (saved as Partial<MatDesignState> | undefined)?.design;
        return MAT_DESIGNS.some((d) => d.id === design) ? { ...current, design: design! } : current;
      },
    },
  ),
);
