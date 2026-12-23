"use client";

import { useCallback } from "react";
import { barKg, DEADLIFT, pressGain } from "../config/deadlift";
import { deadliftLive, useDeadliftStore } from "../model/deadlift.store";
import { liftFactors } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";
import { LiftRing } from "./LiftRing";

const MESSAGE = {
  setup: "Get set…",
  grind: "Mash SPACE to lift!",
  pull: "Pull!",
  lockout: "Lockout!",
  lower: "Nice rep",
} as const;

/**
 * On-screen part of the deadlift game: rep count and weight at the top, and at the
 * bottom a SPACE key with a ring round it that fills as you mash Space (or tap the
 * key) and drains on its own — faster, and with less per press, every rep.
 */
export function DeadliftHud() {
  const active = useRoomStore((s) => s.focusedId === DEADLIFT.itemId && s.entering === null);
  const phase = useDeadliftStore((s) => s.phase);
  const reps = useDeadliftStore((s) => s.reps);
  const best = useDeadliftStore((s) => s.best);

  const press = useCallback(() => {
    const game = useDeadliftStore.getState();
    if (game.phase !== "grind") return;
    deadliftLive.power = Math.min(1, deadliftLive.power + pressGain(game.reps) * liftFactors().press);
  }, []);

  if (!active) return null;
  const grinding = phase === "grind";
  return (
    // Rep panel top-right (under the buttons), ring bottom-right: the middle stays clear for you.
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-end pt-24 pr-4 sm:pr-10">
      <div className="rounded-2xl bg-neutral-900/80 px-5 py-2.5 text-center text-white shadow-lg backdrop-blur">
        <p className="text-xs tracking-widest text-white/60 uppercase">Deadlift</p>
        <p className="text-lg font-semibold tabular-nums">
          Rep {reps + 1} · {barKg(reps)} kg
        </p>
        <p className="text-xs text-white/60 tabular-nums">
          Reps this set: {reps} · Best: {best}
        </p>
      </div>

      {/* Bottom-right, out of the middle of the view, so it never covers your hands and the weights. */}
      <div className="absolute right-4 bottom-24 flex flex-col items-center gap-2 sm:right-10 sm:bottom-28">
        <LiftRing live={deadliftLive} reps={reps} grinding={grinding} message={MESSAGE[phase]} onPress={press} />
        <p className="text-xs text-white/80 drop-shadow">Esc to stop</p>
      </div>
    </div>
  );
}
