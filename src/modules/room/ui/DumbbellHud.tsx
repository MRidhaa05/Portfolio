"use client";

import { useCallback } from "react";
import { DUMBBELL_WEIGHTS } from "@/modules/assets";
import { DUMBBELL_EXERCISES, DUMBBELLS, pressGain } from "../config/dumbbells";
import { bestKey, dumbbellLive, useDumbbellStore } from "../model/dumbbell.store";
import { liftFactors } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";
import { LiftRing } from "./LiftRing";

const MESSAGE = {
  pick: "",
  setup: "Picking them up…",
  grind: "Mash SPACE to lift!",
  lift: "Up!",
  top: "Squeeze!",
  lower: "Nice rep",
} as const;

const chip = "pointer-events-auto rounded-full px-3 py-1.5 text-sm font-medium tabular-nums ring-1 transition-colors";
const chipOn = "bg-white text-neutral-900 ring-white";
const chipOff = "bg-white/5 text-white/85 ring-white/20 hover:bg-white/15";

/**
 * On-screen part of the dumbbell game: first a picker (weight, exercise, standing at
 * the rack or seated on the bench), then the rep counter and the SPACE ring.
 */
export function DumbbellHud() {
  const focusedId = useRoomStore((s) => s.focusedId);
  const entering = useRoomStore((s) => s.entering);
  const { phase, kg, exercise, seated, reps, best, choose, start, stop } = useDumbbellStore();
  const here = (focusedId === DUMBBELLS.rackId || focusedId === DUMBBELLS.benchId) && entering === null;

  const press = useCallback(() => {
    const game = useDumbbellStore.getState();
    if (game.phase !== "grind") return;
    dumbbellLive.power = Math.min(1, dumbbellLive.power + pressGain(game.reps, game.kg, game.exercise) * liftFactors().press);
  }, []);

  if (!here) return null;
  const move = DUMBBELL_EXERCISES.find((e) => e.id === exercise)!;
  const record = best[bestKey(exercise, kg)] ?? 0;

  if (phase === "pick") {
    const begin = () => {
      const room = useRoomStore.getState();
      const spot = seated ? DUMBBELLS.benchId : DUMBBELLS.rackId;
      // Sitting down / standing up moves you to the bench or back to the rack.
      if (room.focusedId !== spot) room.focus(spot, room.focusView);
      start();
    };
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center p-4 sm:p-8">
        <div className="pointer-events-auto w-full max-w-xl rounded-2xl bg-neutral-900/85 p-5 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur">
          <p className="text-xs tracking-widest text-white/55 uppercase">Dumbbells</p>
          <p className="mt-0.5 text-lg font-semibold">Pick your weight and exercise</p>

          <p className="mt-4 mb-2 text-xs font-medium text-white/60">Weight (each)</p>
          <div className="flex flex-wrap gap-1.5">
            {DUMBBELL_WEIGHTS.map((w) => (
              <button key={w} type="button" className={`${chip} ${w === kg ? chipOn : chipOff}`} onClick={() => choose({ kg: w })}>
                {w} kg
              </button>
            ))}
          </div>

          <p className="mt-4 mb-2 text-xs font-medium text-white/60">Exercise</p>
          <div className="grid grid-cols-2 gap-1.5">
            {DUMBBELL_EXERCISES.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => choose({ exercise: e.id })}
                className={`pointer-events-auto rounded-xl px-3 py-2 text-left ring-1 transition-colors ${e.id === exercise ? "bg-white text-neutral-900 ring-white" : "bg-white/5 text-white ring-white/15 hover:bg-white/15"}`}
              >
                <span className="block text-sm font-semibold">{e.name}</span>
                <span className={`block text-[11px] ${e.id === exercise ? "text-neutral-500" : "text-white/55"}`}>{e.detail}</span>
              </button>
            ))}
          </div>

          <p className="mt-4 mb-2 text-xs font-medium text-white/60">Position</p>
          <div className="flex gap-1.5">
            <button type="button" className={`${chip} ${!seated ? chipOn : chipOff}`} onClick={() => choose({ seated: false })}>
              Standing
            </button>
            <button type="button" className={`${chip} ${seated ? chipOn : chipOff}`} onClick={() => choose({ seated: true })}>
              On the bench
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-xs text-white/55">{record > 0 ? `Best: ${record} reps at ${kg} kg` : "Heavier = harder from the first rep"}</p>
            <button type="button" autoFocus onClick={begin} className="pointer-events-auto rounded-full bg-white px-5 py-2 text-sm font-semibold text-neutral-900 hover:bg-neutral-200">
              Start set →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    // Rep panel top-right (under the buttons), ring bottom-right: the middle stays clear for you.
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-end pt-24 pr-4 sm:pr-10">
      <div className="rounded-2xl bg-neutral-900/80 px-5 py-2.5 text-center text-white shadow-lg backdrop-blur">
        <p className="text-xs tracking-widest text-white/60 uppercase">
          {move.name} · {seated ? "Seated" : "Standing"}
        </p>
        <p className="text-lg font-semibold tabular-nums">
          Rep {reps + 1} · 2 × {kg} kg
        </p>
        <p className="text-xs text-white/60 tabular-nums">
          Reps this set: {reps} · Best: {record}
        </p>
      </div>
      {/* Bottom-right, out of the middle of the view, so it never covers your hands and the weights. */}
      <div className="absolute right-4 bottom-24 flex flex-col items-center gap-2 sm:right-10 sm:bottom-28">
        <LiftRing live={dumbbellLive} reps={reps} grinding={phase === "grind"} message={MESSAGE[phase]} onPress={press} />
        <p className="text-xs text-white/80 drop-shadow">
          Esc to stop ·{" "}
          <button type="button" className="pointer-events-auto underline underline-offset-2" onClick={stop}>
            change weight or exercise
          </button>
        </p>
      </div>
    </div>
  );
}
