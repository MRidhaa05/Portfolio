"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, type CanvasProps } from "@react-three/fiber";
import { useLayoutEffect, useState } from "react";
import { useRenderQuality, type RenderQuality } from "./quality";

/** Sharpest pixel ratio we ever render at (2× covers retina; more costs a lot for little). */
const MAX_DPR = 2;

/**
 * Project-wide defaults for every 3D canvas: shadows, a full-size container and an
 * adaptive render quality (see `useRenderQuality`). It starts in the middle (up to
 * 1.5× pixels) and, if frames keep dropping, steps down to 1× without post effects
 * so slower laptops and phones stay smooth. It never steps back up (that flickered).
 * Pass `dpr` to fix the pixel ratio instead.
 */
export function SceneCanvas({ children, className = "", dpr: fixedDpr, ...props }: CanvasProps & { className?: string }) {
  const [screenDpr] = useState(() => (typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, MAX_DPR)));
  // `?quality=0|1|2` pins the quality level (the smoke test uses it, so its numbers don't
  // depend on when a slow test machine happens to step down).
  const [pinned] = useState(() => {
    if (typeof window === "undefined") return null;
    const q = new URLSearchParams(window.location.search).get("quality");
    return q === "0" || q === "1" || q === "2" ? (Number(q) as RenderQuality) : null;
  });
  useLayoutEffect(() => {
    if (pinned !== null) useRenderQuality.setState({ level: pinned });
  }, [pinned]);
  const level = useRenderQuality((s) => s.level);
  const setLevel = useRenderQuality((s) => s.setLevel);
  const dpr = level === 2 ? screenDpr : level === 1 ? Math.min(screenDpr, 1.5) : 1;
  const step = (by: -1) => setLevel(Math.max(0, Math.min(2, useRenderQuality.getState().level + by)) as RenderQuality);

  return (
    <div className={`relative h-full w-full ${className}`}>
      <Canvas
        shadows="percentage"
        dpr={fixedDpr ?? dpr}
        gl={{ antialias: true }}
        {...props}
      >
        {/* Only ever steps down: every change resizes the canvas (a blank frame) and rebuilds the post effects (a hitch). */}
        {pinned === null && <PerformanceMonitor onDecline={() => step(-1)} />}
        {children}
      </Canvas>
    </div>
  );
}
