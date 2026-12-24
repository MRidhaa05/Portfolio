import { create } from "zustand";

/** The bookshelf: which book is off the shelf and open in front of you, if any. */
interface ShelfStore {
  openId: string | null;
  open: (id: string) => void;
  close: () => void;
}

export const useShelfStore = create<ShelfStore>()((set) => ({
  openId: null,
  open: (openId) => set({ openId }),
  close: () => set({ openId: null }),
}));
