import { create } from "zustand";

/**
 * How much rendering the device can afford, adjusted live by the canvas's
 * performance monitor:
 * - 2: full pixel ratio, post effects at full quality
 * - 1: pixel ratio up to 1.5×, lighter post effects (the starting point)
 * - 0: 1× pixels, no post effects
 */
export type RenderQuality = 0 | 1 | 2;

interface QualityState {
  level: RenderQuality;
  setLevel: (level: RenderQuality) => void;
}

export const useRenderQuality = create<QualityState>()((set) => ({
  level: 1,
  setLevel: (level) => set({ level }),
}));
