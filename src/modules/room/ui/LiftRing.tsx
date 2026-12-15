"use client";

import { useEffect, useRef } from "react";

const RING = { size: 132, radius: 56, stroke: 9 } as const;
const CIRCUMFERENCE = 2 * Math.PI * RING.radius;

/**
 * The lifting games' button prompt: a SPACE key with a ring round it that shows
 * `live.power` (0–1, read every frame — no re-renders). Space presses (not holding
 * it down) and taps on the key call `onPress`. The ring turns yellow, then red, as
 * the reps go up.
 */
export function LiftRing({
  live,
  reps,
  grinding,
  message,
  onPress,
}: {
  live: { power: number };
  reps: number;
  grinding: boolean;
  message: string;
  onPress: () => void;
}) {
  const ring = useRef<SVGCircleElement>(null);
  const key = useRef<HTMLButtonElement>(null);
  const press = useRef(onPress);
  useEffect(() => {
    press.current = onPress;
  }, [onPress]);

  const bump = () => key.current?.animate([{ transform: "scale(0.9)" }, { transform: "scale(1)" }], { duration: 120 });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      event.preventDefault();
      if (event.repeat) return;
      press.current();
      bump();
    };
    window.addEventListener("keydown", onKey);
    let frame = 0;
    const draw = () => {
      ring.current?.setAttribute("stroke-dashoffset", String(CIRCUMFERENCE * (1 - live.power)));
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(frame);
    };
  }, [live]);

  return (
    <div className="flex flex-col items-center gap-3">
      <p className={`text-lg font-bold text-white drop-shadow-md ${grinding ? "animate-pulse" : ""}`}>{message}</p>
      <button
        ref={key}
        type="button"
        aria-label="Press to lift (Space)"
        onPointerDown={() => {
          press.current();
          bump();
        }}
        className="pointer-events-auto relative grid place-items-center rounded-full"
        style={{ width: RING.size, height: RING.size, opacity: grinding ? 1 : 0.55 }}
      >
        <svg width={RING.size} height={RING.size} className="absolute inset-0 -rotate-90">
          <circle cx={RING.size / 2} cy={RING.size / 2} r={RING.radius} fill="rgba(23,23,23,0.7)" stroke="rgba(255,255,255,0.18)" strokeWidth={RING.stroke} />
          <circle
            ref={ring}
            cx={RING.size / 2}
            cy={RING.size / 2}
            r={RING.radius}
            fill="none"
            stroke={reps < 4 ? "#4ade80" : reps < 8 ? "#facc15" : "#f87171"}
            strokeWidth={RING.stroke}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE}
          />
        </svg>
        <span className="relative rounded-lg border-b-4 border-neutral-400 bg-white px-4 py-2 text-sm font-bold tracking-wider text-neutral-900 shadow">SPACE</span>
      </button>
    </div>
  );
}
