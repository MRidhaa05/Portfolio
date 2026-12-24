"use client";

import { useEffect, useState } from "react";
import { DAILY_BONUS, QUESTS, TITLES } from "../../content/quests";
import { isClaimable, type QuestDef } from "../../lib/progress";
import { useProgressStore } from "../../model/progress.store";
import { goToQuest, menuSound } from "./actions";
import { MenuIcon } from "./MenuIcon";
import { sysButton, sysButtonOn, sysHeading, sysWindow } from "./styles";

/** Hours, minutes and seconds left until the daily quests start again. */
function useTimeLeft() {
  const [left, setLeft] = useState("");
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const s = Math.max(0, Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()) / 1000));
      setLeft([s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":"));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return left;
}

/** The quest window: daily and side quests, how far you are, and rewards to accept. */
export function QuestPanel() {
  const [tab, setTab] = useState<QuestDef["kind"]>("daily");
  const claimed = useProgressStore((s) => s.claimed);
  const claimAll = useProgressStore((s) => s.claimAll);
  const waiting = useProgressStore((s) => QUESTS.filter((q) => isClaimable(s, q)).length);
  const streak = useProgressStore((s) => s.streak);
  const left = useTimeLeft();
  // Finished ones move to the bottom.
  const quests = QUESTS.filter((q) => q.kind === tab).sort((a, b) => Number(claimed.includes(a.id)) - Number(claimed.includes(b.id)));
  const done = quests.filter((q) => claimed.includes(q.id)).length;

  return (
    <div className={`${sysWindow} flex max-h-[min(620px,calc(100dvh-48px))] flex-col px-4 pt-4 pb-3`}>
      <div className="text-center">
        <h3 className={sysHeading}>
          <MenuIcon name="quest" className="h-4 w-4" /> Quest info
        </h3>
        <p className="mt-2 text-[12.5px] text-[#bfe6ff]">{tab === "daily" ? "Daily quest: get stronger." : "Side quests: get to know the room."}</p>
      </div>

      <div className="mt-3 flex gap-1.5" role="tablist" aria-label="Quests">
        {(["daily", "side"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            data-row
            role="tab"
            aria-selected={tab === kind}
            onClick={() => {
              setTab(kind);
              menuSound("select");
            }}
            className={`${sysButton} flex-1 ${tab === kind ? sysButtonOn : ""}`}
          >
            {kind === "daily" ? "Daily" : "Side"}
          </button>
        ))}
      </div>

      <ul className="mt-2 min-h-0 flex-1 divide-y divide-[#6fd0ff]/15 sys-scroll overflow-y-auto pr-1.5 [scrollbar-gutter:stable]">
        {quests.map((q) => (
          <QuestRow key={q.id} quest={q} />
        ))}
      </ul>

      <div className="mt-2 border-t border-[#6fd0ff]/30 pt-2 text-[11.5px] leading-snug text-[#a9d8f5]">
        {waiting > 1 && (
          <button
            type="button"
            data-row
            onClick={() => {
              claimAll();
              menuSound("confirm");
            }}
            className={`${sysButton} ${sysButtonOn} mb-2 w-full py-1.5`}
          >
            Accept all {waiting} rewards
          </button>
        )}
        {tab === "daily" ? (
          <>
            <p className="flex justify-between gap-3">
              <span>
                All {quests.length} in one day: +{DAILY_BONUS.xp} XP, +{DAILY_BONUS.points} points
              </span>
              <span className="shrink-0 tabular-nums">
                {done}/{quests.length}
              </span>
            </p>
            <p className="mt-1 flex justify-between gap-3">
              <span>{streak > 0 ? `Streak: ${streak} ${streak === 1 ? "day" : "days"}. Miss a day and it ends.` : "Finish them all to start a streak."}</span>
              <span className="shrink-0 font-semibold text-[#ff9c9c] tabular-nums">{left}</span>
            </p>
          </>
        ) : (
          <p>
            {done} of {quests.length} done. Some also earn a title.
          </p>
        )}
      </div>
    </div>
  );
}

function QuestRow({ quest }: { quest: QuestDef }) {
  const count = useProgressStore((s) => s.counts[quest.id] ?? 0);
  const claimed = useProgressStore((s) => s.claimed.includes(quest.id));
  const claim = useProgressStore((s) => s.claim);
  const ready = count >= quest.goal && !claimed;
  const title = TITLES.find((t) => t.id === quest.unlocks);
  const go = quest.go;

  return (
    <li className={`py-2 ${claimed ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-2.5">
        <span aria-hidden className={`grid h-[17px] w-[17px] shrink-0 place-items-center border ${count >= quest.goal ? "border-[#8effc0] text-[#8effc0] shadow-[0_0_8px_rgba(110,255,180,0.6)]" : "border-[#8fdcff]/70"}`}>
          {count >= quest.goal && <MenuIcon name="check" className="h-3.5 w-3.5" strokeWidth={3} />}
        </span>
        <p className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-white">{quest.title}</p>
        <p className={`shrink-0 text-[12.5px] font-semibold tabular-nums ${count >= quest.goal ? "text-[#8effc0]" : "text-[#dff3ff]"}`}>
          [{count}/{quest.goal}
          {quest.unit ? ` ${quest.unit}` : ""}]
        </p>
      </div>
      {!claimed && (
        <div className="mt-1 flex items-end gap-3 pl-[27px]">
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] leading-snug text-[#a9d8f5]">{quest.detail}</p>
            <p className="mt-0.5 text-[11px] text-[#ffd58a]">
              {quest.xp} XP{title ? ` · Title: ${title.name}` : ""}
            </p>
          </div>
          {ready ? (
            <button
              type="button"
              data-row
              onClick={() => {
                claim(quest.id);
                menuSound("confirm");
              }}
              className={`${sysButton} ${sysButtonOn} shrink-0`}
            >
              Accept reward
            </button>
          ) : (
            go && (
              <button type="button" data-row aria-label={`Go to: ${quest.title}`} onClick={() => goToQuest(go)} className={`${sysButton} shrink-0`}>
                Go
              </button>
            )
          )}
        </div>
      )}
      {!claimed && (
        <div aria-hidden className="mt-1.5 ml-[27px] h-[3px] overflow-hidden bg-[#6fd0ff]/15">
          <div className="h-full bg-[#4fc3ff] shadow-[0_0_8px_#4fc3ff] transition-[width] duration-500" style={{ width: `${(count / quest.goal) * 100}%` }} />
        </div>
      )}
    </li>
  );
}
