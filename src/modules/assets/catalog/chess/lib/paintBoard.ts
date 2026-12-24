import type { CanvasTexture } from "three";
import { createCanvasTexture, drawWoodGrain } from "@/shared/three";
import { BOARD, FRAME } from "./board";
import type { BoardLook } from "./looks";

/** Paints a board from above: frame, inlay, squares, and the letters and numbers. */
const SIZE = 1536;
const METRE = SIZE / (BOARD + FRAME * 2);

function randomFrom(seed: number) {
  let s = seed * 7919 + 17;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Wandering veins, like polished stone. */
function veins(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, vein: string, seed: number) {
  const random = randomFrom(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = vein;
  for (let i = 0; i < 9; i++) {
    let [px, py] = [x + random() * w, y + random() * h];
    let angle = random() * Math.PI * 2;
    ctx.globalAlpha = 0.08 + random() * 0.32;
    ctx.lineWidth = (0.004 + random() * 0.022) * Math.min(w, h);
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let k = 0; k < 14; k++) {
      angle += (random() - 0.5) * 1.1;
      px += Math.cos(angle) * w * 0.12;
      py += Math.sin(angle) * h * 0.12;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function speckles(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, dot: string, seed: number) {
  const random = randomFrom(seed);
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 60; i++) {
    ctx.globalAlpha = 0.1 + random() * 0.35;
    ctx.fillStyle = random() < 0.35 ? "#ffffff" : dot;
    const s = 1 + random() * 2.6;
    ctx.fillRect(x + random() * (w - s), y + random() * (h - s), s, s);
  }
  ctx.globalAlpha = 1;
}

function area(ctx: CanvasRenderingContext2D, look: BoardLook, part: "light" | "dark" | "frame", x: number, y: number, w: number, h: number, seed: number, vertical: boolean) {
  const base = look[part];
  const vein = part === "frame" ? look.frameVein : look[`${part}Vein`];
  switch (look.surface) {
    case "wood":
      return drawWoodGrain(ctx, x, y, w, h, { base, grain: vein, seed, density: part === "frame" ? 30 : 34, vertical });
    case "marble":
    case "model":
      return veins(ctx, x, y, w, h, base, vein, seed);
    case "stone":
      return speckles(ctx, x, y, w, h, base, vein, seed);
    case "glass": {
      const shine = ctx.createLinearGradient(x, y, x + w, y + h);
      shine.addColorStop(0, vein);
      shine.addColorStop(0.35, base);
      shine.addColorStop(1, base);
      ctx.fillStyle = shine;
      return ctx.fillRect(x, y, w, h);
    }
    default:
      ctx.fillStyle = base;
      ctx.fillRect(x, y, w, h);
  }
  if (look.surface === "neon" && part !== "frame") {
    ctx.strokeStyle = vein;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
    ctx.globalAlpha = 1;
  }
}

/** `flipped`: Black is nearest the bottom edge. */
export function paintBoard(look: BoardLook, coordinates: boolean, flipped: boolean): CanvasTexture {
  return createCanvasTexture(SIZE, SIZE, (ctx) => {
    const edge = FRAME * METRE;
    const cell = (BOARD * METRE) / 8;
    // Four frame pieces, mitred at the corners.
    for (let side = 0; side < 4; side++) {
      ctx.save();
      ctx.translate(SIZE / 2, SIZE / 2);
      ctx.rotate((side * Math.PI) / 2);
      ctx.translate(-SIZE / 2, -SIZE / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(SIZE, 0);
      ctx.lineTo(SIZE - edge - 1, edge + 1);
      ctx.lineTo(edge + 1, edge + 1);
      ctx.clip();
      area(ctx, look, "frame", 0, 0, SIZE, edge + 2, 7 + side, false);
      ctx.restore();
    }
    ctx.fillStyle = look.inlay;
    const rim = 7;
    ctx.fillRect(edge - rim, edge - rim, cell * 8 + rim * 2, cell * 8 + rim * 2);
    for (let row = 0; row < 8; row++) {
      for (let column = 0; column < 8; column++) {
        const dark = (row + column) % 2 === 1; // the near left corner is dark
        area(ctx, look, dark ? "dark" : "light", edge + column * cell, edge + row * cell, cell, cell, 11 + row * 8 + column, dark);
      }
    }
    if (!coordinates) return;
    ctx.fillStyle = look.inlay;
    ctx.font = "600 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 8; i++) {
      const letter = "abcdefgh"[flipped ? 7 - i : i];
      const number = String(flipped ? i + 1 : 8 - i);
      const at = edge + (i + 0.5) * cell;
      ctx.fillText(letter, at, SIZE - edge + 34);
      ctx.fillText(number, edge - 30, at);
      // The other two sides face him.
      for (const [text, x, y] of [[letter, at, edge - 34], [number, SIZE - edge + 30, at]] as const) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI);
        ctx.fillText(text, 0, 0);
        ctx.restore();
      }
    }
  });
}
