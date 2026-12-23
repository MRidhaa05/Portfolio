import { create } from "zustand";

/**
 * The notebook at the desk. `desk`: lying there. `coming`: floating over to your avatar and
 * opening. `reading`: open in his hands. `leaving`: closing and floating back.
 */
export type NotebookPhase = "desk" | "coming" | "reading" | "leaving";

interface NotebookStore {
  phase: NotebookPhase;
  /** The two pages it's open at (0 = the first two). */
  spread: number;
  spreads: number;
  /** A page being turned: 1 = on to the next, -1 = back. */
  turning: 1 | -1 | null;
  /** Asked to put it back before it was open: he finishes opening it first. */
  closeNext: boolean;
  open: () => void;
  close: () => void;
  turn: (direction: 1 | -1) => void;
}

export const useNotebookStore = create<NotebookStore>()((set) => ({
  phase: "desk",
  spread: 0,
  spreads: 1,
  turning: null,
  closeNext: false,
  open: () => set((s) => (s.phase === "desk" ? { phase: "coming", turning: null, closeNext: false } : s)),
  close: () => set((s) => (s.phase === "reading" ? { phase: "leaving" } : s.phase === "coming" ? { closeNext: true } : s)),
  turn: (direction) =>
    set((s) => {
      const to = s.spread + direction;
      return s.phase !== "reading" || s.turning || to < 0 || to >= s.spreads ? s : { turning: direction };
    }),
}));

/** In your avatar's hands, or on the way there or back. */
export const isHoldingNotebook = (s: Pick<NotebookStore, "phase">) => s.phase !== "desk";
