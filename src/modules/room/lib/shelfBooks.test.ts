import { describe, expect, it } from "vitest";
import { SHELF } from "@/modules/assets";
import type { Favourite } from "../content/bookshelf";
import { packRows } from "./paintShelf";
import { buildShelves, type ShelfContent } from "./shelfBooks";
import { planShelves } from "./shelfLayout";

const favourites = (n: number): Favourite[] => Array.from({ length: n }, (_, i) => ({ title: `Title ${i}`, why: "Because." }));
const content = (projects: number, books: number, anime: number): ShelfContent => ({
  name: "Me",
  about: { headline: "Hello", intro: "Intro", chapters: [{ heading: "Then", text: "…" }] },
  skills: ["TypeScript"],
  contactLinks: [],
  projects: Array.from({ length: projects }, (_, i) => ({ title: `Project ${i}`, summary: "What it is", tech: ["React"], gallery: Array.from({ length: i }, (_, n) => ({ caption: `Picture ${n}` })) })),
  books: favourites(books),
  anime: favourites(anime),
});

describe("bookshelf", () => {
  it("puts the book about me first on the top shelf, then a book per project", () => {
    const [top, books, anime] = buildShelves(content(3, 2, 4));
    expect(top.map((b) => b.kind)).toEqual(["about", "project", "project", "project"]);
    expect([books.length, anime.length]).toEqual([2, 4]);
  });

  it("gives every book its own id and an even number of pages", () => {
    const all = buildShelves(content(5, 3, 3)).flat();
    expect(new Set(all.map((b) => b.id)).size).toBe(all.length);
    for (const b of all) expect(b.pages.length % 2, b.id).toBe(0);
  });

  it("shows every picture of a project", () => {
    const [top] = buildShelves(content(6, 0, 0));
    top.slice(1).forEach((b, i) => expect(b.pages.flatMap((p) => (p.kind === "pictures" ? p.pictures : [])).length).toBe(i));
  });

  it.each([[1, 1, 1], [3, 4, 5], [12, 20, 30]])("keeps %i projects, %i books and %i anime on their shelves without overlapping", (...n) => {
    const { books, fillers } = planShelves(buildShelves(content(...n)));
    const spans = [
      ...books.map((b) => ({ y: b.position[1], x: b.position[0], w: b.faceOut ? b.size[2] : b.size[0] })),
      ...fillers.filter((f) => !f.flat).map((f) => ({ y: f.position[1], x: f.position[0], w: f.size[0] })),
    ].map(({ y, x, w }) => ({ y, from: x - w / 2, to: x + w / 2 }));
    for (const y of SHELF.levels) {
      const row = spans.filter((s) => s.y === y).sort((a, b) => a.from - b.from);
      expect(row.length).toBeGreaterThan(0);
      expect(row[0].from).toBeGreaterThanOrEqual(-SHELF.inner / 2);
      expect(row[row.length - 1].to).toBeLessThanOrEqual(SHELF.inner / 2);
      row.slice(1).forEach((s, i) => expect(s.from).toBeGreaterThanOrEqual(row[i].to - 1e-6));
    }
  });

  it("packs what's printed into rows that fit", () => {
    expect(packRows([60, 50, 30], 100)).toEqual({ cells: [{ x: 0, row: 0 }, { x: 0, row: 1 }, { x: 50, row: 1 }], rows: 2 });
  });
});
