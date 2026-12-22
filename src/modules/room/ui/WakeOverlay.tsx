"use client";

import { useEffect, useRef, useState } from "react";
import { usePlayerStore } from "@/modules/player";
import { Button } from "@/shared/ui";
import { WAKE } from "../config/wake";
import { useRoomStore } from "../model/room.store";

/** Eyelid openness over time (seconds, 0 = shut, 1 = open): two tired blinks, then awake. */
const LIDS: [number, number][] = [
  [0, 0], [1.2, 0], [1.75, 0.38], [2.05, 0.32], [2.35, 0], [2.8, 0],
  [3.15, 0.6], [3.35, 0.55], [3.55, 0.08], [3.75, 0.12], [WAKE.eyesOpen, 1],
];

function openness(t: number) {
  for (let i = 1; i < LIDS.length; i++) {
    const [t1, v1] = LIDS[i];
    if (t <= t1) {
      const [t0, v0] = LIDS[i - 1];
      const x = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * x * x * (3 - 2 * x);
    }
  }
  return 1;
}
const smooth = (t: number, a: number, b: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

const CONTROLS: [string, string][] = [
  ["W A S D", "Walk"],
  ["Shift", "Run"],
  ["Space", "Jump"],
  ["C", "Crouch (hold)"],
  ["Mouse", "Look around"],
  ["E", "Use things (chess, wardrobe, TV…)"],
  ["Esc", "Pause"],
];

/**
 * 2D layer of the wake-up intro: eyelids that blink open (blurry and dim at first),
 * then the "Get up" card with the controls.
 */
export function WakeOverlay() {
  const finishWaking = useRoomStore((s) => s.finishWaking);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const haze = useRef<HTMLDivElement>(null);
  const [prompt, setPrompt] = useState(false);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const t = (performance.now() - useRoomStore.getState().wakeStart) / 1000;
      const open = openness(t);
      const shut = `${(1 - open) * 52}%`;
      for (const lid of [top.current, bottom.current]) {
        if (!lid) continue;
        lid.style.height = shut;
        lid.style.visibility = open > 0.995 ? "hidden" : "visible";
      }
      if (haze.current) {
        const groggy = 1 - smooth(t, 3.4, 5.6);
        haze.current.style.backdropFilter = `blur(${(groggy * 7).toFixed(2)}px)`;
        haze.current.style.backgroundColor = `rgba(8,6,4,${(0.55 * groggy).toFixed(3)})`;
      }
      if (t >= WAKE.prompt) setPrompt(true);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const getUp = () => {
    finishWaking();
    // Capture the mouse straight away (still inside this click's user gesture).
    setTimeout(() => usePlayerStore.getState().requestLock(), 60);
  };

  return (
    <div className="absolute inset-0 z-10 overflow-hidden">
      <div ref={haze} className="pointer-events-none absolute inset-0" />
      <div ref={top} className="pointer-events-none absolute inset-x-[-10%] top-0 rounded-b-[50%] bg-black shadow-[0_20px_60px_40px_#000]" />
      <div ref={bottom} className="pointer-events-none absolute inset-x-[-10%] bottom-0 rounded-t-[50%] bg-black shadow-[0_-20px_60px_40px_#000]" />

      {!prompt && (
        <button
          type="button"
          onClick={finishWaking}
          className="absolute right-5 bottom-5 rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 ring-1 ring-white/20 hover:bg-white/20"
        >
          Skip intro
        </button>
      )}

      {prompt && (
        <div className="animate-in fade-in absolute inset-x-0 bottom-8 grid place-items-center px-6">
          <div className="w-full max-w-sm rounded-2xl bg-white/95 p-6 text-neutral-900 shadow-xl ring-1 ring-black/5">
            <h2 className="text-lg font-semibold tracking-tight">Morning. Time to get up.</h2>
            <p className="mt-1 text-sm text-neutral-600">Have a look around my room. Walk up to things and press E to use them.</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {CONTROLS.map(([key, action]) => (
                <div key={key} className="contents">
                  <dt>
                    <kbd className="rounded-md bg-neutral-100 px-2 py-0.5 font-sans text-xs font-medium ring-1 ring-black/10">{key}</kbd>
                  </dt>
                  <dd className="text-neutral-600">{action}</dd>
                </div>
              ))}
            </dl>
            <Button variant="solid" onClick={getUp} autoFocus className="mt-5">
              Get up
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
