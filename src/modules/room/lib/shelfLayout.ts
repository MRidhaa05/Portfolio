import { SHELF } from "@/modules/assets";
import { createRandom } from "@/shared/lib";
import type { BookKind, ShelfBook } from "./shelfBooks";

export interface PlacedBook {
  book: ShelfBook;
  /** Thickness, height, depth (metres). */
  size: [number, number, number];
  /** Middle of its bottom edge, in the bookshelf's own space. */
  position: [number, number, number];
  /** Cover to the room instead of spine. */
  faceOut: boolean;
}

/** An untitled book that only fills space. `flat` = lying on its side. */
export interface Filler {
  size: [number, number, number];
  position: [number, number, number];
  flat: boolean;
  /** 0–1: picks its colour. */
  tone: number;
}

export interface ShelfPlan {
  books: PlacedBook[];
  fillers: Filler[];
  /** Where the brass bookends stand (x, y), each with books on its left. */
  bookends: [number, number][];
}

/** Usual sizes by kind; each book varies a little from these. */
const SIZES: Record<BookKind, [number, number, number]> = {
  about: [0.036, 0.28, 0.205],
  project: [0.044, 0.265, 0.19],
  book: [0.034, 0.228, 0.155],
  anime: [0.026, 0.19, 0.128],
};

const GAP = 0.0015;
/** Books line up a little behind the front edge of the shelf. */
const SPINE_Z = SHELF.front - 0.035;
const HALF = SHELF.inner / 2 - 0.012;

/**
 * Where every book stands. Each shelf's first book faces the room, its others stand beside
 * it spine out, held by a bookend; untitled books take up part of what's left. Thinner books are used if you
 * have so many favourites that they wouldn't fit otherwise.
 */
export function planShelves(shelves: ShelfBook[][]): ShelfPlan {
  const random = createRandom(31);
  const plan: ShelfPlan = { books: [], fillers: [], bookends: [] };
  shelves.forEach((books, s) => {
    const y = SHELF.levels[SHELF.levels.length - 1 - s];
    if (y === undefined || !books.length) return;
    const sizes = books.map(({ kind }) => {
      const [w, h, d] = SIZES[kind];
      return [w * (0.9 + random() * 0.25), h * (0.95 + random() * 0.09), d] as [number, number, number];
    });

    // The one facing the room stands on the left, leaning back against its stand.
    let x = -HALF;
    const [first, ...rest] = books;
    const cover = sizes[0];
    plan.books.push({ book: first, size: cover, position: [x + cover[2] / 2 + 0.012, y, SPINE_Z - 0.06], faceOut: true });
    x += cover[2] + 0.05;

    const wanted = rest.reduce((sum, _, i) => sum + sizes[i + 1][0] + GAP, 0);
    const squeeze = Math.min(1, (HALF - 0.01 - x) / Math.max(wanted, 0.001));
    rest.forEach((book, i) => {
      const [w, h, d] = sizes[i + 1];
      const thin = w * squeeze;
      plan.books.push({ book, size: [thin, h, d], position: [x + thin / 2, y, SPINE_Z - d / 2], faceOut: false });
      x += thin + GAP * squeeze;
    });
    if (rest.length && HALF - x > 0.01) plan.bookends.push([x, y]);
    x += 0.05;

    // A short stack lying flat, then a few standing at the far end.
    if (HALF - x > 0.24) {
      let top = y;
      for (let i = 0; i < 3 - (s % 2); i++) {
        const size: Filler["size"] = [0.022 + random() * 0.014, 0.21 - i * 0.012, 0.15 - i * 0.006];
        plan.fillers.push({ size, position: [x + 0.105 + random() * 0.01, top, SPINE_Z - size[2] / 2 - random() * 0.012], flat: true, tone: random() });
        top += size[0] + 0.0005;
      }
      x += 0.24;
    }
    let end = HALF;
    while (end - x > 0.045) {
      const size: Filler["size"] = [0.02 + random() * 0.018, 0.17 + random() * 0.07, 0.14];
      plan.fillers.push({ size, position: [end - size[0] / 2, y, SPINE_Z - size[2] / 2 - random() * 0.01], flat: false, tone: random() });
      end -= size[0] + GAP;
    }
  });
  return plan;
}
