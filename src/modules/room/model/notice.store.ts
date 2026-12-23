import { create } from "zustand";

/** A system window that pops up by itself (quest finished, level up…). */
export interface Notice {
  id: number;
  kind: "quest" | "level" | "title" | "daily";
  heading: string;
  text: string;
  /** Smaller lines underneath, e.g. the rewards. */
  lines?: string[];
}

interface NoticeState {
  /** The first one is on screen; the rest wait their turn. */
  queue: Notice[];
  push: (notice: Omit<Notice, "id">) => void;
  next: () => void;
}

let nextId = 1;

export const useNoticeStore = create<NoticeState>()((set) => ({
  queue: [],
  push: (notice) => set((s) => ({ queue: [...s.queue, { ...notice, id: nextId++ }] })),
  next: () => set((s) => ({ queue: s.queue.slice(1) })),
}));
