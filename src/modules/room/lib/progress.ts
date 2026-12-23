/**
 * Levels, stats and quests: the rules, as plain functions on plain data (the store in
 * model/progress.store.ts keeps and saves the result).
 */
export const STATS = [
  { id: "str", short: "STR", name: "Strength", effect: "Each press of Space lifts more" },
  { id: "vit", short: "VIT", name: "Vitality", effect: "More HP, and the lifting ring drains slower" },
  { id: "agi", short: "AGI", name: "Agility", effect: "Walk and run faster" },
  { id: "sen", short: "SEN", name: "Sense", effect: "Reach things from further away" },
  { id: "int", short: "INT", name: "Intelligence", effect: "More XP from quests" },
] as const;
export type StatId = (typeof STATS)[number]["id"];
export type Stats = Record<StatId, number>;
export type StatBonus = Partial<Stats>;

export type QuestEvent =
  | "make-bed"
  | "deadlift-rep"
  | "deadlift-set"
  | "dumbbell-rep"
  | "any-rep"
  | "walk"
  | "chess-move"
  | "chess-game"
  | "chess-win"
  | "chess-lesson"
  | "portfolio"
  | "open-project"
  | "visit"
  | "wear"
  | "time"
  | "music"
  | "pet-cat";

export interface QuestDef {
  id: string;
  kind: "daily" | "side";
  title: string;
  detail: string;
  event: QuestEvent;
  goal: number;
  unit?: string;
  /** Count different things (spots, outfits…), not how often. */
  unique?: boolean;
  /** Keep the best single amount instead of adding up. */
  best?: boolean;
  xp: number;
  /** Id of the title that comes with the reward. */
  unlocks?: string;
  /** Where the quest's Go button takes you. */
  go?: { to: "item"; id: string } | { to: "bed" | "walk" | "overview" };
}

export interface TitleDef {
  id: string;
  name: string;
  how: string;
  bonus: StatBonus;
  /** Unlocked by this many days in a row with every daily quest done. */
  streak?: number;
}

export interface Progress {
  level: number;
  xp: number;
  /** Stat points left to spend. */
  points: number;
  stats: Stats;
  titles: string[];
  title: string;
  /** Local date (yyyy-mm-dd) the daily quests belong to. */
  day: string;
  /** How far each quest is; daily ones are cleared at midnight. */
  counts: Record<string, number>;
  /** For `unique` quests: what has been counted already. */
  seen: Record<string, string[]>;
  /** Quests whose reward has been accepted. */
  claimed: string[];
  /** Days in a row with every daily quest done, and the last such day. */
  streak: number;
  streakDay: string;
}

export interface Rules {
  quests: QuestDef[];
  titles: TitleDef[];
  dailyBonus: { xp: number; points: number };
}

export const BASE_STAT = 10;
export const POINTS_PER_LEVEL = 3;

export const newProgress = (day: string): Progress => ({
  level: 1,
  xp: 0,
  points: 0,
  stats: { str: BASE_STAT, vit: BASE_STAT, agi: BASE_STAT, sen: BASE_STAT, int: BASE_STAT },
  titles: ["newcomer"],
  title: "newcomer",
  day,
  counts: {},
  seen: {},
  claimed: [],
  streak: 0,
  streakDay: "",
});

/** Local calendar day, e.g. "2026-12-23". */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayBefore = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
};

/** XP needed to go from `level` to the next one. */
export const xpToNext = (level: number) => 100 + (level - 1) * 50;

export const isDone = (p: Progress, q: QuestDef) => (p.counts[q.id] ?? 0) >= q.goal;
export const isClaimable = (p: Progress, q: QuestDef) => isDone(p, q) && !p.claimed.includes(q.id);

/** Something happened in the room: moves every quest it counts for. Returns what was just finished. */
export function record(p: Progress, rules: Rules, event: QuestEvent, amount = 1, key?: string): { progress: Progress; finished: QuestDef[] } {
  const counts = { ...p.counts };
  const seen = { ...p.seen };
  const finished: QuestDef[] = [];
  let changed = false;
  for (const q of rules.quests) {
    if (q.event !== event) continue;
    const before = counts[q.id] ?? 0;
    if (before >= q.goal) continue;
    let after = before;
    if (q.unique) {
      if (key === undefined || seen[q.id]?.includes(key)) continue;
      seen[q.id] = [...(seen[q.id] ?? []), key];
      after = seen[q.id].length;
    } else if (q.best) after = Math.max(before, amount);
    else after = before + amount;
    after = Math.min(q.goal, after);
    if (after === before) continue;
    counts[q.id] = after;
    changed = true;
    if (after >= q.goal) finished.push(q);
  }
  return { progress: changed ? { ...p, counts, seen } : p, finished };
}

function addXp(p: Progress, amount: number): Progress {
  let { level, xp, points } = p;
  xp += Math.round(amount);
  while (xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level += 1;
    points += POINTS_PER_LEVEL;
  }
  return { ...p, level, xp, points };
}

const unlock = (p: Progress, id: string): Progress => (p.titles.includes(id) ? p : { ...p, titles: [...p.titles, id] });

/** Accept a finished quest's reward. The last daily quest of the day also pays the bonus. */
export function claim(p: Progress, rules: Rules, id: string, xpFactor = 1): { progress: Progress; allDaily: boolean } {
  const quest = rules.quests.find((q) => q.id === id);
  if (!quest || !isClaimable(p, quest)) return { progress: p, allDaily: false };
  let next = addXp({ ...p, claimed: [...p.claimed, id] }, quest.xp * xpFactor);
  if (quest.unlocks) next = unlock(next, quest.unlocks);
  const allDaily = quest.kind === "daily" && rules.quests.every((q) => q.kind !== "daily" || next.claimed.includes(q.id));
  if (allDaily) {
    next = addXp(next, rules.dailyBonus.xp * xpFactor);
    next.points += rules.dailyBonus.points;
    next.streak = p.streakDay === dayBefore(p.day) ? p.streak + 1 : 1;
    next.streakDay = p.day;
    for (const t of rules.titles) if (t.streak && next.streak >= t.streak) next = unlock(next, t.id);
  }
  return { progress: next, allDaily };
}

/** A new day: finished rewards you forgot are paid out, then the daily quests start again. */
export function startDay(p: Progress, rules: Rules, today: string, xpFactor = 1): Progress {
  if (p.day === today) return p;
  let next = p;
  const daily = rules.quests.filter((q) => q.kind === "daily");
  for (const q of daily) next = claim(next, rules, q.id, xpFactor).progress;
  const ids = new Set(daily.map((q) => q.id));
  const keep = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([id]) => !ids.has(id)));
  return {
    ...next,
    day: today,
    counts: keep(next.counts),
    seen: keep(next.seen),
    claimed: next.claimed.filter((id) => !ids.has(id)),
    // A missed day ends the streak.
    streak: next.streakDay === dayBefore(today) ? next.streak : 0,
  };
}

export function spendPoint(p: Progress, stat: StatId): Progress {
  if (p.points < 1) return p;
  return { ...p, points: p.points - 1, stats: { ...p.stats, [stat]: p.stats[stat] + 1 } };
}

/** Base stats plus everything worn (outfit, title). */
export function totalStats(stats: Stats, ...bonuses: (StatBonus | undefined)[]): Stats {
  const total = { ...stats };
  for (const bonus of bonuses) for (const { id } of STATS) total[id] += bonus?.[id] ?? 0;
  return total;
}

const over = (value: number) => Math.max(0, value - BASE_STAT);
/** What the stats do in the room (each one stops growing somewhere sensible). */
export function effects(stats: Stats, level: number) {
  return {
    /** × how much one press of Space fills the lifting ring. */
    press: 1 + Math.min(0.6, over(stats.str) * 0.03),
    /** × how fast the ring drains. */
    drain: 1 - Math.min(0.5, over(stats.vit) * 0.025),
    /** × walking and running speed. */
    speed: 1 + Math.min(0.35, over(stats.agi) * 0.02),
    /** Extra reach (metres). */
    reach: Math.min(1.2, over(stats.sen) * 0.08),
    /** × XP from quests. */
    xp: 1 + Math.min(0.6, over(stats.int) * 0.03),
    maxHp: 100 + (level - 1) * 10 + over(stats.vit) * 5,
  };
}

/** HP a lifting rep costs: more as the set goes on. */
export const repCost = (repInSet: number) => 3 + repInSet * 0.5;
/** Below this share of your HP you're exhausted, and the ring drains faster. */
export const EXHAUSTED = { below: 0.2, drain: 1.35 } as const;
