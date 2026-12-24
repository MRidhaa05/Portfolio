"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/modules/player";
import { QIBLA, ROOM_PLACE } from "../../config/prayerMat";
import { compassPoint } from "../../lib/qibla";
import { matHeading, usePrayerMatStore } from "../../model/prayerMat.store";
import { useMenuStore } from "../../model/menu.store";
import { useRoomStore } from "../../model/room.store";

const POINTS = [
  ["N", 0],
  ["E", 90],
  ["S", 180],
  ["W", 270],
] as const;

/** The compass you see while you carry the prayer mat: the dial turns with you, the Kaaba marks the qibla. */
export function QiblaCompass() {
  const carried = usePrayerMatStore((s) => s.phase === "carried");
  const walking = useRoomStore((s) => s.mode === "firstPerson");
  const locked = usePlayerStore((s) => s.locked);
  const menuOpen = useMenuStore((s) => s.phase !== "closed");
  return carried && walking && locked && !menuOpen ? <Compass /> : null;
}

function Compass() {
  const { turn, facing, clear } = usePrayerMatStore((s) => s.guide);
  const atTable = usePlayerStore((s) => s.prompt !== null);
  const dial = useRef<SVGGElement>(null);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      dial.current?.setAttribute("transform", `rotate(${-matHeading.current})`);
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);

  const ready = facing && clear;
  return (
    <aside aria-label="Qibla compass" className="pointer-events-none absolute bottom-6 left-5 z-10 flex items-center gap-4 rounded-2xl bg-neutral-900/80 py-3 pr-5 pl-3 text-white shadow-lg backdrop-blur-sm sm:left-8">
      <svg viewBox="-60 -60 120 120" className="h-28 w-28 shrink-0" aria-hidden>
        <circle r="56" className={`fill-neutral-950/60 transition-colors duration-200 ${facing ? "stroke-emerald-400" : "stroke-white/25"}`} strokeWidth={facing ? 3 : 1.5} />
        <g ref={dial}>
          {Array.from({ length: 24 }, (_, i) => (
            <line key={i} y1="-52" y2={i % 6 ? -48 : -45} transform={`rotate(${i * 15})`} className="stroke-white/40" strokeWidth="1.2" />
          ))}
          {POINTS.map(([name, at]) => (
            <text key={name} y="-18" transform={`rotate(${at})`} textAnchor="middle" className={name === "N" ? "fill-red-400" : "fill-white/60"} fontSize="10" fontWeight="600">
              {name}
            </text>
          ))}
          {/* The Kaaba, at the qibla */}
          <g transform={`rotate(${QIBLA})`}>
            <line y1="-8" y2="-31" className={facing ? "stroke-emerald-400" : "stroke-amber-300"} strokeWidth="2" strokeLinecap="round" />
            <rect x="-7" y="-46" width="14" height="14" rx="1" className="fill-neutral-950 stroke-amber-300" strokeWidth="1" />
            <rect x="-7" y="-43" width="14" height="2.6" className="fill-amber-300" />
          </g>
          <circle r="2.5" className="fill-white/80" />
        </g>
        {/* The way you face */}
        <path d="M0 -59 l5 -1 l-5 9 l-5 -9 z" className="fill-white" />
      </svg>
      <div className="w-48">
        <p className="text-[11px] text-white/60">
          Qibla from {ROOM_PLACE.name}: {Math.round(QIBLA)}° {compassPoint(QIBLA)}
        </p>
        <p className={`mt-0.5 text-sm font-semibold ${ready ? "text-emerald-300" : facing ? "text-amber-200" : ""}`}>
          {!facing ? `Turn ${Math.abs(turn)}° to the ${turn > 0 ? "right" : "left"}` : clear ? "Facing the qibla" : "Facing the qibla, but there's no space here"}
        </p>
        <p className="mt-1 text-[11px] text-white/80">
          {ready && !atTable ? (
            <>
              <kbd className="mr-1.5 rounded bg-white/20 px-1.5 font-sans">E</kbd>
              Lay the mat down
            </>
          ) : facing && !clear ? (
            "Look at an open part of the floor"
          ) : (
            "Look at the floor where you want it"
          )}
        </p>
      </div>
    </aside>
  );
}
