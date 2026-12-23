import { create } from "zustand";

/** At the open wardrobe: whether you've turned round to show your back. */
export const useWardrobeStore = create<{ turned: boolean }>()(() => ({ turned: false }));
