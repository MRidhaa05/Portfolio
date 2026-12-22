import { create } from "zustand";
import type { Interactable } from "./types";

/** Shared between the 3D controller (inside the canvas) and the 2D HUD (outside it). */
interface PlayerState {
  /** True while the mouse is captured (pointer lock) and the player can move. */
  locked: boolean;
  /** The object under the crosshair (name, what E does, credit), or null. */
  prompt: Interactable | null;
  /** Registered by the controller; the HUD calls it from a click (browsers require a user gesture). */
  requestLock: () => void;
  setLocked: (locked: boolean) => void;
  setPrompt: (prompt: Interactable | null) => void;
}

export const usePlayerStore = create<PlayerState>()((set) => ({
  locked: false,
  prompt: null,
  requestLock: () => {},
  setLocked: (locked) => set({ locked }),
  setPrompt: (prompt) => set((s) => (s.prompt?.id === prompt?.id ? s : { prompt })),
}));
