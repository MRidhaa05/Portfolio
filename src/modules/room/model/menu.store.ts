import { create } from "zustand";

/** The system menu's main buttons, top to bottom. */
export type MenuCategory = "status" | "quests" | "equipment" | "cat" | "mat" | "portfolio" | "travel" | "time" | "music" | "settings";
export type MenuConfirm = "logout" | "reset";

/** `closing` plays the fade-out before the menu unmounts. */
export type MenuPhase = "closed" | "open" | "closing";

interface MenuState {
  phase: MenuPhase;
  /** Selected main button (its sub-menu is shown), or null. */
  category: MenuCategory | null;
  /** A confirmation dialog on top of the menu (e.g. log out). */
  confirm: MenuConfirm | null;
  /** Outfit being tried on (hovered in Equipment) by the character in the menu. */
  trying: string | null;
  /** Menu chimes on/off. */
  sounds: boolean;
  /** Ambient room sound (room tone, PC hum, crickets at night). */
  ambient: boolean;
  /** Set while the screen flashes before opening a page (e.g. the portfolio). */
  travel: string | null;
  show: () => void;
  hide: () => void;
  select: (category: MenuCategory | null) => void;
  setConfirm: (confirm: MenuConfirm | null) => void;
  tryOn: (outfitId: string | null) => void;
  setSounds: (sounds: boolean) => void;
  setAmbient: (ambient: boolean) => void;
  travelTo: (href: string) => void;
}

const CLOSE_MS = 180;

export const useMenuStore = create<MenuState>()((set, get) => ({
  phase: "closed",
  category: null,
  confirm: null,
  trying: null,
  sounds: true,
  ambient: true,
  travel: null,
  show: () => set({ phase: "open", category: null, confirm: null, trying: null }),
  hide: () => {
    if (get().phase !== "open") return;
    set({ phase: "closing", confirm: null, trying: null });
    window.setTimeout(() => {
      if (get().phase === "closing") set({ phase: "closed", category: null });
    }, CLOSE_MS);
  },
  select: (category) => set({ category, confirm: null, trying: null }),
  setConfirm: (confirm) => set({ confirm }),
  tryOn: (trying) => set({ trying }),
  setSounds: (sounds) => set({ sounds }),
  setAmbient: (ambient) => set({ ambient }),
  travelTo: (travel) => set({ travel, phase: "closed", confirm: null }),
}));
