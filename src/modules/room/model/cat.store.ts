import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CAT_COATS, type CatCoat } from "@/modules/assets";

interface CatState {
  coat: CatCoat;
  setCoat: (coat: CatCoat) => void;
}

/** Which colour the cat is. Saved in this browser (localStorage). */
export const useCatStore = create<CatState>()(
  persist((set) => ({ coat: CAT_COATS[0].id, setCoat: (coat) => set({ coat }) }), {
    name: "room-cat",
    version: 1,
    // A colour that no longer exists falls back to the first.
    merge: (saved, current) => {
      const coat = (saved as Partial<CatState> | undefined)?.coat;
      return CAT_COATS.some((c) => c.id === coat) ? { ...current, coat: coat! } : current;
    },
  }),
);
