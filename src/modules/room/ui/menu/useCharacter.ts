"use client";

import { outfitById, useOutfitStore } from "@/modules/avatar";
import { OUTFIT_BONUS, TITLES } from "../../content/quests";
import { effects, STATS, totalStats, xpToNext, type StatBonus } from "../../lib/progress";
import { useProgressStore } from "../../model/progress.store";

/** Everything the menu shows about you: level, HP, title, outfit and stats with what's worn. */
export function useCharacter() {
  const level = useProgressStore((s) => s.level);
  const xp = useProgressStore((s) => s.xp);
  const points = useProgressStore((s) => s.points);
  const base = useProgressStore((s) => s.stats);
  const titleId = useProgressStore((s) => s.title);
  const hp = useProgressStore((s) => Math.round(s.hp));
  const outfitId = useOutfitStore((s) => s.outfitId);
  const mix = useOutfitStore((s) => s.mix);
  const outfit = outfitById(outfitId, mix);
  const title = TITLES.find((t) => t.id === titleId) ?? TITLES[0];
  const stats = totalStats(base, OUTFIT_BONUS[outfit.id], title.bonus);
  const can = effects(stats, level);
  return { level, xp, xpGoal: xpToNext(level), points, base, stats, title, outfit, can, hp: Math.min(hp, can.maxHp) };
}

/** "+3 STR  +1 AGI", or null if it adds nothing. */
export function bonusText(bonus: StatBonus | undefined) {
  const parts = STATS.filter((s) => bonus?.[s.id]).map((s) => `+${bonus![s.id]} ${s.short}`);
  return parts.length ? parts.join("  ") : null;
}
