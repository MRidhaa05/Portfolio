import * as THREE from "three";
import type { UvRect } from "@/modules/assets";
import { createCanvasTexture } from "@/shared/three";
import type { PlacedBook } from "./shelfLayout";

/** Everything on the shelves is printed on one picture, so it all shares one material. */
const WIDTH = 2048;
const ROW = 512;
const STRIP = 64;
const PLATE = { width: 480, height: 64 };
const SWATCH = 32;

/** Untitled books: quiet cloth colours, so the ones you can read stand out. */
export const FILLER_COLORS = ["#4b4a45", "#6d6250", "#3f4a4d", "#74695c", "#57453b"];

interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ShelfPrint {
  texture: THREE.CanvasTexture;
  /** By book id. */
  books: Map<string, { spine: UvRect; cover: UvRect; cloth: UvRect }>;
  pages: UvRect;
  fillers: UvRect[];
  plates: UvRect[];
}

const SERIF = "Georgia, 'Times New Roman', serif";
const GOLD = "#e6cf9a";
const CREAM = "#f6efdf";

/** Puts cells of the given widths into rows. */
export function packRows(widths: number[], rowWidth = WIDTH): { cells: { x: number; row: number }[]; rows: number } {
  let x = 0;
  let row = 0;
  const cells = widths.map((w) => {
    if (x && x + w > rowWidth) {
      x = 0;
      row++;
    }
    const cell = { x, row };
    x += w;
    return cell;
  });
  return { cells, rows: widths.length ? row + 1 : 0 };
}

/** Breaks text into lines that fit. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > width) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return line ? [...lines, line] : lines;
}

/** The largest font size (down to `min`) at which the text fits on one line. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number, size: number, min: number, weight = "600") {
  for (; size > min; size--) {
    ctx.font = `${weight} ${size}px ${SERIF}`;
    if (ctx.measureText(text).width <= width) break;
  }
  ctx.font = `${weight} ${size}px ${SERIF}`;
}

function paintSpine(ctx: CanvasRenderingContext2D, { x, y, w, h }: Cell, { book }: PlacedBook) {
  ctx.fillStyle = book.color;
  ctx.fillRect(x, y, w, h);
  // Raised bands and gold rules on hardbacks; a white band with a colour block on manga.
  const manga = book.kind === "anime";
  if (manga) {
    ctx.fillStyle = CREAM;
    ctx.fillRect(x, y + h * 0.13, w, h * 0.74);
    ctx.fillStyle = book.color;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.79, w * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (const at of [0.07, 0.17, 0.83, 0.93]) {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(x, y + h * at + 3, w, 3);
      ctx.fillStyle = GOLD;
      ctx.fillRect(x, y + h * at, w, 3);
    }
    if (book.kind === "project") {
      ctx.fillStyle = GOLD;
      ctx.save();
      ctx.translate(x + w / 2, y + h * 0.88);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-w * 0.09, -w * 0.09, w * 0.18, w * 0.18);
      ctx.restore();
    }
  }
  // The title runs down the spine.
  const room = h * (manga ? 0.54 : 0.6);
  ctx.save();
  ctx.translate(x + w / 2, y + h * (manga ? 0.17 : 0.2));
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = manga ? "#1d1d20" : CREAM;
  fit(ctx, book.title, room, Math.round(w * 0.52), 13);
  ctx.fillText(book.title, 0, 0, room);
  ctx.restore();
}

function paintCover(ctx: CanvasRenderingContext2D, { x, y, w, h }: Cell, { book }: PlacedBook) {
  ctx.fillStyle = book.color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fillRect(x + w * 0.05, y, 3, h); // the hinge
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.strokeRect(x + w * 0.11, y + h * 0.06, w * 0.82, h * 0.88);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + w * 0.135, y + h * 0.08, w * 0.77, h * 0.84);
  const middle = x + w * 0.52;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = CREAM;
  const size = Math.round(w * 0.135);
  ctx.font = `600 ${size}px ${SERIF}`;
  const lines = wrap(ctx, book.title, w * 0.68);
  lines.forEach((line, i) => ctx.fillText(line, middle, y + h * 0.4 + (i - (lines.length - 1) / 2) * size * 1.2, w * 0.7));
  const below = y + h * 0.4 + (lines.length / 2) * size * 1.2;
  ctx.fillStyle = GOLD;
  ctx.fillRect(middle - w * 0.12, below + h * 0.03, w * 0.24, 3);
  if (book.by) {
    ctx.font = `400 ${Math.round(w * 0.07)}px ${SERIF}`;
    ctx.fillText(book.by, middle, y + h * 0.82, w * 0.7);
  }
}

/** Prints every spine, facing cover, page edge and name plate onto one picture. */
export function printShelf(placed: PlacedBook[], labels: readonly string[]): ShelfPrint {
  // Printed in the book's own proportions, so nothing looks stretched.
  const spineWidth = (b: PlacedBook) => Math.max(24, Math.round((ROW * b.size[0]) / b.size[1]));
  const coverWidth = (b: PlacedBook) => (b.faceOut ? Math.round((ROW * b.size[2]) / b.size[1]) : 0);
  const { cells, rows } = packRows(placed.map((b) => spineWidth(b) + coverWidth(b)));
  const plateRows = Math.ceil(labels.length / 4);
  const height = rows * ROW + STRIP + plateRows * PLATE.height;

  const uv = ({ x, y, w, h }: Cell, inset = 1): UvRect => ({
    u0: (x + inset) / WIDTH,
    u1: (x + w - inset) / WIDTH,
    v0: 1 - (y + h - inset) / height,
    v1: 1 - (y + inset) / height,
  });

  const books: ShelfPrint["books"] = new Map();
  const plates: UvRect[] = [];
  const strip = rows * ROW;
  const pagesCell: Cell = { x: 0, y: strip, w: STRIP * 2, h: STRIP };
  const fillerCells = FILLER_COLORS.map((_, i): Cell => ({ x: STRIP * 2 + i * SWATCH, y: strip, w: SWATCH, h: STRIP }));

  const texture = createCanvasTexture(WIDTH, height, (ctx) => {
    placed.forEach((b, i) => {
      const at = { y: cells[i].row * ROW, h: ROW };
      const spine: Cell = { ...at, x: cells[i].x, w: spineWidth(b) };
      paintSpine(ctx, spine, b);
      // (Anywhere in the top band of a spine is plain cloth.)
      const cloth: Cell = { x: spine.x + spine.w * 0.25, y: spine.y + 6, w: spine.w * 0.5, h: 20 };
      let cover = cloth;
      if (b.faceOut) {
        cover = { ...at, x: spine.x + spine.w, w: coverWidth(b) };
        paintCover(ctx, cover, b);
      }
      books.set(b.book.id, { spine: uv(spine), cover: uv(cover), cloth: uv(cloth) });
    });

    ctx.fillStyle = "#efe6d2";
    ctx.fillRect(pagesCell.x, pagesCell.y, pagesCell.w, pagesCell.h);
    ctx.fillStyle = "rgba(120,98,66,0.35)";
    for (let x = 1; x < pagesCell.w; x += 4) ctx.fillRect(pagesCell.x + x, pagesCell.y, 1, pagesCell.h);
    fillerCells.forEach((c, i) => {
      ctx.fillStyle = FILLER_COLORS[i];
      ctx.fillRect(c.x, c.y, c.w, c.h);
    });

    labels.forEach((label, i) => {
      const cell: Cell = { x: (i % 4) * PLATE.width, y: strip + STRIP + Math.floor(i / 4) * PLATE.height, w: PLATE.width, h: PLATE.height };
      const brass = ctx.createLinearGradient(0, cell.y, 0, cell.y + cell.h);
      brass.addColorStop(0, "#d9bd7d");
      brass.addColorStop(0.5, "#c3a25c");
      brass.addColorStop(1, "#a88645");
      ctx.fillStyle = brass;
      ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
      ctx.strokeStyle = "rgba(60,40,10,0.55)";
      ctx.lineWidth = 2;
      ctx.strokeRect(cell.x + 6, cell.y + 6, cell.w - 12, cell.h - 12);
      ctx.fillStyle = "#33240c";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      fit(ctx, label, cell.w - 60, 34, 16);
      ctx.fillText(label, cell.x + cell.w / 2, cell.y + cell.h / 2 + 2, cell.w - 50);
      plates.push(uv(cell));
    });
  });
  return { texture, books, pages: uv(pagesCell), fillers: fillerCells.map((c) => uv(c, 6)), plates };
}
