"use client";

import { TITLES } from "../../content/quests";
import { STATS, type StatId } from "../../lib/progress";
import { useProgressStore } from "../../model/progress.store";
import { menuSound } from "./actions";
import { CharacterView } from "./CharacterStage";
import { MenuIcon } from "./MenuIcon";
import { Bar } from "./StatusPanel";
import { bonusText, useCharacter } from "./useCharacter";

const percent = (factor: number) => (Math.abs(factor - 1) < 0.005 ? "normal" : `${factor >= 1 ? "+" : "−"}${Math.abs(Math.round((factor - 1) * 100))}%`);

/** Status: spend stat points, see what each stat does for you, and pick the title you wear. */
export function StatsPanel() {
  const { level, xp, xpGoal, hp, points, base, stats, title, can } = useCharacter();
  const spend = useProgressStore((s) => s.spend);
  const wearTitle = useProgressStore((s) => s.wearTitle);
  const owned = useProgressStore((s) => s.titles);
  const streak = useProgressStore((s) => s.streak);

  const now: Record<StatId, string> = {
    str: `${percent(can.press)} lift`,
    vit: `${can.maxHp} HP, ${percent(can.drain)} drain`,
    agi: `${percent(can.speed)} speed`,
    sen: can.reach ? `+${can.reach.toFixed(1)} m reach` : "normal reach",
    int: `${percent(can.xp)} XP`,
  };

  return (
    <div className="space-y-3 px-1">
      {/* Small screens have no character window on the left */}
      <div className="space-y-1.5 lg:hidden">
        <CharacterView className="h-44" />
        <Bar label="HP" value={hp} max={can.maxHp} fill="bg-linear-to-b from-[#9ef07a] to-[#3fb83a]" />
        <Bar label="XP" value={xp} max={xpGoal} fill="bg-linear-to-b from-[#ffd37a] to-[#f29100]" />
      </div>

      <div className="flex items-center justify-between rounded-[4px] bg-black/[0.04] px-3 py-2 text-[12px] text-[#5a5a60]">
        <span>
          Level <b className="text-[#3d3d42]">{level}</b>
        </span>
        <span>
          Streak <b className="text-[#3d3d42]">{streak === 1 ? "1 day" : `${streak} days`}</b>
        </span>
        <span className={points ? "font-semibold text-[#b56a00]" : ""}>
          Points <b>{points}</b>
        </span>
      </div>

      <ul className="space-y-1">
        {STATS.map((s) => (
          <li key={s.id} className="flex items-center gap-3 rounded-[4px] bg-white/70 px-3 py-1.5 ring-1 ring-black/[0.05]">
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[13px] font-medium text-[#4a4a50]">{s.name}</p>
              <p className="text-[11px] text-[#77777d]">{s.effect}</p>
            </div>
            <div className="text-right leading-tight tabular-nums">
              <p className="text-[15px] font-semibold text-[#3d3d42]">
                {stats[s.id]}
                {stats[s.id] > base[s.id] && <span className="ml-1 text-[11px] text-[#b56a00]">(+{stats[s.id] - base[s.id]})</span>}
              </p>
              <p className="text-[10.5px] text-[#77777d]">{now[s.id]}</p>
            </div>
            <button
              type="button"
              data-row
              aria-label={`Add a point to ${s.name}`}
              disabled={points < 1}
              onClick={() => {
                spend(s.id);
                menuSound("select");
              }}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-linear-to-b from-[#ffc964] to-[#f08c00] text-white shadow-sm transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e08300] disabled:from-[#e2e2e6] disabled:to-[#d3d3d8] disabled:text-[#a5a5ab] disabled:hover:scale-100"
            >
              <MenuIcon name="plus" className="h-4 w-4" strokeWidth={2.6} />
            </button>
          </li>
        ))}
      </ul>

      <div>
        <h4 className="mb-1.5 px-1 text-[12px] font-semibold text-[#5a5a60]">Titles</h4>
        <ul className="space-y-1">
          {TITLES.map((t) => {
            const has = owned.includes(t.id);
            const on = t.id === title.id;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  data-row
                  disabled={!has}
                  aria-pressed={on}
                  onClick={() => {
                    wearTitle(t.id);
                    menuSound("equip");
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-[4px] px-3 py-1.5 text-left ring-1 ring-black/[0.05] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e08300] ${on ? "bg-linear-to-b from-[#ffd88e] to-[#ffae3d] text-[#4a2f00]" : has ? "bg-white/70 text-[#4a4a50] hover:bg-[#fff1d6]" : "bg-black/[0.03] text-[#85858c]"}`}
                >
                  <MenuIcon name={on ? "check" : has ? "ring" : "lock"} className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-[12.5px] font-medium">{t.name}</span>
                    {!has && <span className="block text-[10.5px]">{t.how}</span>}
                  </span>
                  <span className="shrink-0 text-[10.5px] font-semibold tabular-nums">{bonusText(t.bonus)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
