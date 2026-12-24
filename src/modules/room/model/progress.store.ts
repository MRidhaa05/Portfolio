import { useOutfitStore, type Look } from "@/modules/avatar";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DAILY_BONUS, OUTFIT_BONUS, QUESTS, TITLES } from "../content/quests";
import {
  claim as claimQuest,
  dayKey,
  effects,
  EXHAUSTED,
  isClaimable,
  newProgress,
  record as recordEvent,
  repCost,
  spendPoint,
  startDay,
  totalStats,
  type Progress,
  type QuestEvent,
  type Rules,
  type StatId,
} from "../lib/progress";
import { useNoticeStore } from "./notice.store";

const RULES: Rules = { quests: QUESTS, titles: TITLES, dailyBonus: DAILY_BONUS };

interface ProgressState extends Progress {
  hp: number;
  /** The outfit to put back on next visit. */
  outfitId: string;
  /** What you had on, piece by piece, and your own mix (null in saves from before these existed). */
  look: Look | null;
  mix: Look | null;
  /** Last day the "daily quests have arrived" window was shown. */
  greeted: string;
  record: (event: QuestEvent, amount?: number, key?: string) => void;
  claim: (id: string) => void;
  claimAll: () => void;
  spend: (stat: StatId) => void;
  wearTitle: (id: string) => void;
  /** A lifting rep takes it out of you. */
  tire: (repInSet: number) => void;
  /** Recover some HP (all of it without an amount, e.g. after a sleep). */
  rest: (amount?: number) => void;
  checkDay: () => void;
  greet: () => void;
  reset: () => void;
}

/** Everything worn, added up: the numbers that count right now. */
export function currentStats(p: Pick<Progress, "stats" | "title">, outfitId: string) {
  return totalStats(p.stats, OUTFIT_BONUS[outfitId], TITLES.find((t) => t.id === p.title)?.bonus);
}

/** What your stats do right now. */
export function currentEffects() {
  const p = useProgressStore.getState();
  return effects(currentStats(p, useOutfitStore.getState().outfitId), p.level);
}

/** For the lifting games: how strong a press is, and how fast the ring drains. */
export function liftFactors() {
  const e = currentEffects();
  const tired = useProgressStore.getState().hp < e.maxHp * EXHAUSTED.below;
  return { press: e.press, drain: e.drain * (tired ? EXHAUSTED.drain : 1) };
}

const fresh = () => ({ ...newProgress(dayKey(new Date())), hp: 100, outfitId: "original", look: null as Look | null, mix: null as Look | null, greeted: "" });

/** Your level, stats and quests. Saved in this browser (localStorage). */
export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => {
      /** Saves a change, and announces new levels and titles. */
      const apply = (next: Progress) => {
        const before = get();
        const { push } = useNoticeStore.getState();
        set(next);
        if (next.level > before.level) {
          set({ hp: currentEffects().maxHp });
          push({ kind: "level", heading: "Level up", text: `You reached level ${next.level}.`, lines: [`${next.points} stat points to spend`, "HP fully restored"] });
        }
        for (const id of next.titles) {
          const title = TITLES.find((t) => t.id === id);
          if (title && !before.titles.includes(id)) push({ kind: "title", heading: "Title earned", text: title.name });
        }
      };
      return {
        ...fresh(),
        record: (event, amount, key) => {
          const { progress, finished } = recordEvent(get(), RULES, event, amount, key);
          if (progress !== get()) set({ counts: progress.counts, seen: progress.seen });
          for (const q of finished) {
            useNoticeStore.getState().push({ kind: "quest", heading: "Quest complete", text: q.title, lines: [`Reward: ${q.xp} XP`] });
          }
        },
        claim: (id) => {
          const { progress, allDaily } = claimQuest(get(), RULES, id, currentEffects().xp);
          if (progress === get()) return;
          if (allDaily) {
            useNoticeStore.getState().push({
              kind: "daily",
              heading: "All daily quests done",
              text: `Day ${progress.streak} of your streak.`,
              lines: [`Bonus: ${DAILY_BONUS.xp} XP and ${DAILY_BONUS.points} stat points`],
            });
          }
          apply(progress);
        },
        claimAll: () => {
          for (const q of QUESTS) if (isClaimable(get(), q)) get().claim(q.id);
        },
        spend: (stat) => set(spendPoint(get(), stat)),
        wearTitle: (title) => {
          if (get().titles.includes(title)) set({ title });
        },
        tire: (repInSet) => set((s) => ({ hp: Math.max(1, s.hp - repCost(repInSet)) })),
        rest: (amount = Infinity) => {
          const max = currentEffects().maxHp;
          const hp = Math.min(max, get().hp + amount);
          if (hp !== get().hp) set({ hp });
        },
        checkDay: () => {
          const next = startDay(get(), RULES, dayKey(new Date()), currentEffects().xp);
          if (next !== get()) apply(next);
        },
        greet: () => {
          const { day, greeted } = get();
          if (greeted === day) return;
          set({ greeted: day });
          useNoticeStore.getState().push({
            kind: "daily",
            heading: "Daily quests have arrived",
            text: "Get stronger, one day at a time.",
            lines: QUESTS.filter((q) => q.kind === "daily").map((q) => `${q.title}  [${q.goal}${q.unit ? ` ${q.unit}` : ""}]`),
          });
        },
        reset: () => set({ ...fresh(), outfitId: get().outfitId, look: get().look, mix: get().mix, greeted: dayKey(new Date()) }),
      };
    },
    {
      name: "room-progress",
      version: 1,
      // The page is also rendered on the server: load the save after mounting (QuestTracker).
      skipHydration: true,
      // Stats added in a later version start at their default.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<ProgressState>;
        return { ...current, ...s, stats: { ...current.stats, ...s.stats } };
      },
    },
  ),
);
