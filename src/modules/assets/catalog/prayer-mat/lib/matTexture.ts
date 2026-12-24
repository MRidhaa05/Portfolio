import { createRandom } from "@/shared/lib";
import { createCanvasTexture, palette } from "@/shared/three";
import { PRAYER_MAT } from "./fold";

const W = 768;
const H = Math.round((W * PRAYER_MAT.length) / PRAYER_MAT.width);
const CANVAS = { width: W * 2, height: H + 32 };

const COLOURS = { field: "#1f4d43", deep: "#143630", gold: "#c9a45c", cream: palette.ivory, wine: "#6e2b2f" } as const;

/** Where each part of the mat is in the texture. */
export const MAT_UV = {
  front: { u0: 0, u1: 0.5, v0: 1, v1: 1 - H / CANVAS.height },
  back: { u0: 0.5, u1: 1, v0: 1, v1: 1 - H / CANVAS.height },
  edge: { u: 0.25, v: 16 / CANVAS.height },
  fringe: { u: 0.75, v: 16 / CANVAS.height },
} as const;

type Ctx = CanvasRenderingContext2D;

/** Eight-pointed star: two squares, one turned. */
function star(ctx: Ctx, x: number, y: number, r: number, fill: string, middle: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  for (let i = 0; i < 2; i++) {
    ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.rotate(Math.PI / 4);
  }
  ctx.fillStyle = middle;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The niche: straight sides up to `spring`, then a pointed arch to `top`. */
function niche(ctx: Ctx, half: number, top: number, spring: number, bottom: number) {
  const c = W / 2;
  ctx.beginPath();
  ctx.moveTo(c - half, bottom);
  ctx.lineTo(c - half, spring);
  ctx.bezierCurveTo(c - half, spring - (spring - top) * 0.62, c - half * 0.35, top + (spring - top) * 0.22, c, top);
  ctx.bezierCurveTo(c + half * 0.35, top + (spring - top) * 0.22, c + half, spring - (spring - top) * 0.62, c + half, spring);
  ctx.lineTo(c + half, bottom);
  ctx.closePath();
}

/** A lamp on its chain, hanging in the niche. */
function lamp(ctx: Ctx, top: number, y: number) {
  const c = W / 2;
  ctx.strokeStyle = ctx.fillStyle = COLOURS.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(c, top);
  ctx.lineTo(c, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c - 16, y);
  ctx.lineTo(c + 16, y);
  ctx.bezierCurveTo(c + 18, y + 26, c + 50, y + 34, c + 42, y + 66);
  ctx.bezierCurveTo(c + 36, y + 92, c + 16, y + 92, c + 14, y + 108);
  ctx.lineTo(c - 14, y + 108);
  ctx.bezierCurveTo(c - 16, y + 92, c - 36, y + 92, c - 42, y + 66);
  ctx.bezierCurveTo(c - 50, y + 34, c - 18, y + 26, c - 16, y);
  ctx.fill();
  star(ctx, c, y + 58, 20, COLOURS.cream, COLOURS.wine);
}

function paintFront(ctx: Ctx) {
  const frame = (inset: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(inset, inset, W - inset * 2, H - inset * 2);
  };
  frame(0, COLOURS.deep);
  frame(20, COLOURS.gold);
  frame(26, COLOURS.wine);
  // Stars all along the border.
  const middle = 66;
  const across = 9;
  const down = 15;
  for (let i = 0; i < across; i++) {
    for (let j = 0; j < down; j++) {
      if (i > 0 && i < across - 1 && j > 0 && j < down - 1) continue;
      const x = middle + ((W - middle * 2) * i) / (across - 1);
      const y = middle + ((H - middle * 2) * j) / (down - 1);
      star(ctx, x, y, 26, (i + j) % 2 ? COLOURS.gold : COLOURS.cream, COLOURS.deep);
    }
  }
  frame(106, COLOURS.gold);
  frame(112, COLOURS.cream);
  frame(122, COLOURS.deep);

  // The niche with its lamp, stars in the corners above it.
  for (const side of [-1, 1]) {
    for (const [dx, y, r] of [[196, 190, 30], [120, 172, 16], [214, 268, 16]]) star(ctx, W / 2 + side * dx, y, r, COLOURS.gold, COLOURS.wine);
  }
  const bottom = H - 150;
  niche(ctx, 226, 164, 480, bottom);
  ctx.fillStyle = COLOURS.gold;
  ctx.fill();
  niche(ctx, 214, 184, 484, bottom - 10);
  ctx.fillStyle = COLOURS.cream;
  ctx.fill();
  niche(ctx, 204, 202, 488, bottom - 20);
  ctx.fillStyle = COLOURS.field;
  ctx.fill();
  lamp(ctx, 204, 330);
}

/** The pattern (left half), its reverse (right half), and plain wool for the edge and fringe. */
export function createMatTexture() {
  return createCanvasTexture(CANVAS.width, CANVAS.height, (ctx) => {
    paintFront(ctx);
    // Woven: faint rows across and flecks in the wool.
    const random = createRandom(5);
    for (let y = 0; y < H; y += 3) {
      ctx.fillStyle = `rgba(0,0,0,${0.05 + random() * 0.07})`;
      ctx.fillRect(0, y, W, 1);
    }
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = random() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
      ctx.fillRect(random() * W, random() * H, 2 + random() * 5, 1.5);
    }
    // The reverse shows the same weave, paler.
    ctx.drawImage(ctx.canvas, 0, 0, W, H, W, 0, W, H);
    ctx.fillStyle = "rgba(190,176,146,0.42)";
    ctx.fillRect(W, 0, W, H);
    ctx.fillStyle = COLOURS.deep;
    ctx.fillRect(0, H, W, 32);
    ctx.fillStyle = COLOURS.cream;
    ctx.fillRect(W, H, W, 32);
  });
}
