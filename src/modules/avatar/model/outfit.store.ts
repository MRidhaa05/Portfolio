import { create } from "zustand";

/** Which wardrobe outfit your avatar is wearing (see config/outfits.ts). */
interface OutfitState {
  outfitId: string;
  wear: (id: string) => void;
}

export const useOutfitStore = create<OutfitState>()((set) => ({
  outfitId: "original",
  wear: (outfitId) => set({ outfitId }),
}));
