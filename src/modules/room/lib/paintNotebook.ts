import { createCanvasTexture } from "@/shared/three";
import { CREDITS_LINK, type NotebookPage } from "./notebookPages";

/** Page texture (pixels), in the shape of the notebook's pages. */
const W = 768;
const H = 1073;
const LINE = 46;
const LEFT = 84;
const RIGHT = W - 54;
const PEN = "'Segoe Print', 'Bradley Hand', 'Noteworthy', 'Chalkboard SE', cursive";
const INK = "#23262f";
const FAINT = "#4f4d4a";
const RED = "#a8322a";
const GREEN = "#2f7d4f";
const BLUE = "#1f4fa3";

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The baseline of ruled line `n` (0 = the heading's). */
const row = (n: number) => 118 + n * LINE;

function paper(ctx: CanvasRenderingContext2D, number: number) {
  ctx.fillStyle = "#f6f1e6";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#cfd6df";
  for (let n = 0; row(n) + 9 < H - 50; n++) ctx.fillRect(0, row(n) + 9, W, 1.5);
  ctx.fillStyle = "#e6b8b2";
  ctx.fillRect(LEFT - 22, 0, 2, H);
  // A soft shadow where the page runs into the spine.
  const inner = number % 2 ? W : 0; // odd page numbers are on the left
  const shade = ctx.createLinearGradient(inner, 0, inner ? W - 90 : 90, 0);
  shade.addColorStop(0, "rgba(60,45,30,0.22)");
  shade.addColorStop(1, "rgba(60,45,30,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = FAINT;
  ctx.font = `22px ${PEN}`;
  ctx.textAlign = number % 2 ? "left" : "right";
  ctx.fillText(String(number), number % 2 ? LEFT : RIGHT, H - 24);
  ctx.textAlign = "left";
}

function heading(ctx: CanvasRenderingContext2D, text: string) {
  ctx.fillStyle = INK;
  ctx.font = `700 46px ${PEN}`;
  ctx.fillText(text, LEFT, row(0), RIGHT - LEFT);
}

function checkbox(ctx: CanvasRenderingContext2D, x: number, y: number, done: boolean) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 1, y - 27);
  ctx.lineTo(x + 29, y - 28);
  ctx.lineTo(x + 30, y + 1);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.stroke();
  if (!done) return;
  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(x + 5, y - 14);
  ctx.lineTo(x + 14, y - 3);
  ctx.lineTo(x + 38, y - 38);
  ctx.stroke();
}

function paint(ctx: CanvasRenderingContext2D, page: NotebookPage) {
  const width = RIGHT - LEFT;
  if (page.kind === "intro") {
    heading(ctx, page.title);
    let n = 2;
    ctx.font = `31px ${PEN}`;
    for (const text of page.lines) {
      for (const line of wrap(ctx, text, width)) ctx.fillText(line, LEFT, row(n++));
      n++;
    }
    ctx.fillStyle = page.done === page.total ? GREEN : RED;
    ctx.font = `700 40px ${PEN}`;
    ctx.fillText(`${page.done} of ${page.total} done`, LEFT, row(n + 1));
  } else if (page.kind === "todo") {
    heading(ctx, page.title);
    const text = LEFT + 56;
    page.items.forEach((item, i) => {
      const n = 2 + i * 3;
      checkbox(ctx, LEFT, row(n), item.done);
      ctx.font = `28px ${PEN}`;
      const room = item.count && !item.done ? ctx.measureText(item.count).width + 18 : 0;
      if (room) {
        ctx.fillStyle = RED;
        ctx.textAlign = "right";
        ctx.fillText(item.count, RIGHT, row(n));
        ctx.textAlign = "left";
      }
      ctx.fillStyle = item.done ? FAINT : INK;
      ctx.font = `700 33px ${PEN}`;
      ctx.fillText(item.title, text, row(n), RIGHT - text - room);
      if (item.done) {
        ctx.strokeStyle = FAINT;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(text - 4, row(n) - 10);
        ctx.lineTo(text + Math.min(ctx.measureText(item.title).width, RIGHT - text) + 6, row(n) - 13);
        ctx.stroke();
      }
      ctx.fillStyle = FAINT;
      ctx.font = `28px ${PEN}`;
      wrap(ctx, item.detail, RIGHT - text)
        .slice(0, 2)
        .forEach((line, k) => ctx.fillText(line, text, row(n) + 38 + k * 34));
    });
  } else if (page.kind === "credits") {
    heading(ctx, page.title);
    ctx.font = `31px ${PEN}`;
    let n = 2;
    for (const text of page.lines) {
      for (const line of wrap(ctx, text, width)) ctx.fillText(line, LEFT, row(n++));
      n++;
    }
    // The link, underlined in blue pen.
    const y = ((CREDITS_LINK.from + CREDITS_LINK.to) / 2) * H + 12;
    ctx.fillStyle = ctx.strokeStyle = BLUE;
    ctx.font = `700 40px ${PEN}`;
    const text = `${page.link} →`;
    ctx.fillText(text, LEFT, y, width);
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(LEFT, y + 15);
    ctx.lineTo(LEFT + Math.min(width, ctx.measureText(text).width), y + 12);
    ctx.stroke();
  } else if (page.kind === "note") {
    heading(ctx, page.title);
    ctx.fillStyle = FAINT;
    ctx.font = `26px ${PEN}`;
    ctx.fillText(page.date, LEFT, row(1));
    ctx.fillStyle = INK;
    ctx.font = `32px ${PEN}`;
    wrap(ctx, page.body, width).forEach((line, i) => ctx.fillText(line, LEFT, row(3 + i)));
  }
}

/** One page as a texture. `number` counts from 1. */
export function createPageTexture(page: NotebookPage, number: number) {
  return createCanvasTexture(W, H, (ctx) => {
    paper(ctx, number);
    paint(ctx, page);
  });
}

/** The black cover: a thin silver frame and the title. */
export function createCoverTexture(title: string) {
  return createCanvasTexture(300, 420, (ctx) => {
    ctx.fillStyle = "#0b0b0d";
    ctx.fillRect(0, 0, 300, 420);
    ctx.strokeStyle = "#8d8f96";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 264, 384);
    ctx.fillStyle = "#e9e6e1";
    ctx.textAlign = "center";
    ctx.font = "italic 700 42px Georgia, serif";
    ctx.fillText(title, 150, 120, 230);
    ctx.fillStyle = "#8d8f96";
    ctx.fillRect(110, 140, 80, 1.5);
  });
}
