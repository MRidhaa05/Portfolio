import { describe, expect, it } from "vitest";
import { OUTFITS } from "@/modules/avatar";
import { DAILY_BONUS, OUTFIT_BONUS, QUESTS, TITLES } from "../content/quests";
import { claim, dayKey, effects, isClaimable, newProgress, POINTS_PER_LEVEL, record, spendPoint, startDay, STATS, totalStats, xpToNext, type Progress, type Rules } from "./progress";

const rules: Rules = { quests: QUESTS, titles: TITLES, dailyBonus: DAILY_BONUS };
const daily = QUESTS.filter((q) => q.kind === "daily");
const quest = (id: string) => QUESTS.find((q) => q.id === id)!;
const finishDaily = (p: Progress) => {
  for (const q of daily) p = claim(record(p, rules, q.event, q.goal).progress, rules, q.id).progress;
  return p;
};

describe("quests", () => {
  it("adds up reps over several sets and finishes once", () => {
    let p = newProgress("2026-12-23");
    for (let i = 0; i < 9; i++) p = record(p, rules, "deadlift-rep").progress;
    expect(isClaimable(p, quest("deadlift"))).toBe(false);
    const tenth = record(p, rules, "deadlift-rep");
    expect(tenth.finished.map((q) => q.id)).toEqual(["deadlift"]);
    expect(record(tenth.progress, rules, "deadlift-rep").finished).toEqual([]);
  });

  it("counts different things only once", () => {
    let p = newProgress("2026-12-23");
    for (const id of ["desk", "desk", "bed"]) p = record(p, rules, "visit", 1, id).progress;
    expect(p.counts.tour).toBe(2);
  });

  it("keeps the best set, not the sum", () => {
    let p = newProgress("2026-12-23");
    for (const reps of [1, 5, 3]) p = record(p, rules, "deadlift-set", reps).progress;
    expect(p.counts["one-set"]).toBe(5);
  });

  it("pays a reward once, and only when finished", () => {
    const p = newProgress("2026-12-23");
    expect(claim(p, rules, "bed").progress).toBe(p);
    const paid = claim(record(p, rules, "make-bed").progress, rules, "bed").progress;
    expect(paid.xp).toBe(quest("bed").xp);
    expect(claim(paid, rules, "bed").progress).toBe(paid);
  });
});

describe("days", () => {
  it("clears daily quests at midnight, keeps side quests and pays forgotten rewards", () => {
    let p = record(newProgress("2026-12-31"), rules, "make-bed").progress;
    p = record(p, rules, "pet-cat").progress;
    p = startDay(p, rules, "2027-01-01");
    expect(p.xp).toBe(quest("bed").xp);
    expect(p.counts).toEqual({ cat: 1 });
    expect(p.claimed).toEqual([]);
  });

  it("builds a streak over consecutive days and drops it after a missed one", () => {
    let p = newProgress("2026-12-30");
    for (const next of ["2026-12-31", "2027-01-01"]) p = startDay(finishDaily(p), rules, next);
    p = finishDaily(p);
    expect(p.streak).toBe(3);
    expect(p.titles).toContain("disciplined");
    expect(startDay(p, rules, "2027-01-03").streak).toBe(0);
  });

  it("uses the local calendar day", () => expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05"));
});

describe("levels and stats", () => {
  it("levels up with points, carrying XP over", () => {
    const p = finishDaily(newProgress("2026-12-23"));
    const earned = daily.reduce((sum, q) => sum + q.xp, 0) + DAILY_BONUS.xp;
    expect(p.level).toBe(3);
    expect(p.xp).toBe(earned - xpToNext(1) - xpToNext(2));
    expect(p.points).toBe(2 * POINTS_PER_LEVEL + DAILY_BONUS.points);
  });

  it("only spends points you have", () => {
    const p = newProgress("2026-12-23");
    expect(spendPoint(p, "str")).toBe(p);
    expect(spendPoint({ ...p, points: 1 }, "str")).toMatchObject({ points: 0, stats: { str: 11 } });
  });

  it("every stat does something, and starts from neutral", () => {
    const base = newProgress("2026-12-23").stats;
    const neutral = effects(base, 1);
    expect(neutral).toEqual({ press: 1, drain: 1, speed: 1, reach: 0, xp: 1, maxHp: 100 });
    for (const { id } of STATS) expect(effects(totalStats(base, { [id]: 5 }), 1)).not.toEqual(neutral);
  });

  it("only refers to titles that exist", () => {
    const ids = TITLES.map((t) => t.id);
    for (const q of QUESTS) if (q.unlocks) expect(ids).toContain(q.unlocks);
    for (const { id } of OUTFITS) expect(OUTFIT_BONUS[id], id).toBeDefined();
  });
});
