"use client";

import { DAILY_BONUS, QUESTS } from "../content/quests";
import { useBedStore } from "../model/bed.store";
import { useProgressStore } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";

const DAILY = QUESTS.filter((q) => q.kind === "daily");

/**
 * Today's quests while you walk around: how far each one is, and the next step for
 * the bed. Nothing is required; rewards are accepted in the system menu.
 */
export function ThingsToDo() {
  const awake = useRoomStore((s) => s.awake);
  const spread = useBedStore((s) => s.spread);
  const corners = useBedStore((s) => s.tucked.filter(Boolean).length);
  const counts = useProgressStore((s) => s.counts);
  const claimed = useProgressStore((s) => s.claimed);
  if (!awake || DAILY.every((q) => claimed.includes(q.id))) return null;
  return (
    <aside aria-label="Daily quests" className="pointer-events-none absolute top-24 left-5 z-10 w-60 border-l-2 border-[#4fc3ff] bg-linear-to-r from-[#061628]/80 to-[#061628]/45 px-3.5 py-3 text-xs text-[#dff3ff] sm:left-8">
      <p className="mb-2 font-semibold text-white">Daily quests</p>
      <ul className="space-y-1.5">
        {DAILY.map((q) => {
          const count = counts[q.id] ?? 0;
          const done = count >= q.goal;
          return (
            <li key={q.id}>
              <p className={`flex justify-between gap-3 ${done ? "text-[#8effc0]" : ""}`}>
                <span>{q.title}</span>
                <span className="tabular-nums">{done ? (claimed.includes(q.id) ? "Done" : "Reward ready") : `${count}/${q.goal}${q.unit === "m" ? " m" : ""}`}</span>
              </p>
              {q.id === "bed" && !done && (
                <p className="mt-0.5 text-[11px] text-[#a9d8f5]">{spread ? `Walk round and tuck in each corner (${corners}/4)` : "Look at the duvet and press E"}</p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-[#ffd58a]">All of them: +{DAILY_BONUS.xp} XP</p>
    </aside>
  );
}
