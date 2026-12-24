import { describe, expect, it } from "vitest";
import { leafCurve, NOTEBOOK, RISE } from "@/modules/assets";
import { NOTEBOOK_CREDITS, NOTEBOOK_INTRO, NOTES } from "../content/notebook";
import { QUESTS } from "../content/quests";
import { buildPages, pageText } from "./notebookPages";

const pages = (counts: Record<string, number> = {}) => buildPages({ counts }, QUESTS, "Things to do", NOTEBOOK_INTRO, NOTES, NOTEBOOK_CREDITS);
const todos = (counts?: Record<string, number>) => pages(counts).flatMap((p) => (p.kind === "todo" ? p.items : []));

describe("notebook pages", () => {
  it("lists every challenge once, two pages to a spread", () => {
    expect(todos().map((i) => i.title)).toEqual([...QUESTS.filter((q) => q.kind === "daily"), ...QUESTS.filter((q) => q.kind === "side")].map((q) => q.title));
    expect(pages().length % 2).toBe(0);
  });

  it("shows how far you are and ticks off what's done", () => {
    const find = (counts: Record<string, number>) => todos(counts).find((i) => i.title === "Deadlifts")!;
    expect(find({ deadlift: 4 })).toMatchObject({ done: false, count: "4/10 reps" });
    expect(find({ deadlift: 10 }).done).toBe(true);
    expect(pageText(pages({ deadlift: 10 })[0])).toContain(`1 of ${QUESTS.length} done`);
  });
});

describe("credits", () => {
  it("has one page that links to them, after the notes", () => {
    const kinds = pages().map((p) => p.kind).filter((k) => k !== "blank");
    expect(kinds.filter((k) => k === "credits")).toHaveLength(1);
    expect(kinds.at(-1)).toBe("credits");
  });
});

describe("a turning page", () => {
  it("goes from the right half to the left without cutting into either, or stretching", () => {
    for (let t = 0; t <= 1; t += 0.1) {
      const curve = leafCurve(t, 0.4);
      for (const [, , angle] of curve) {
        expect(angle).toBeGreaterThanOrEqual(RISE - 1e-9);
        expect(angle).toBeLessThanOrEqual(Math.PI - RISE + 1e-9);
      }
      const length = curve.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - curve[i][0], z - curve[i][1]), 0);
      expect(length).toBeCloseTo(NOTEBOOK.page.width);
    }
    expect(leafCurve(0, 0.4).at(-1)![0]).toBeGreaterThan(0.13);
    expect(leafCurve(1, 0.4).at(-1)![0]).toBeLessThan(-0.13);
  });
});
