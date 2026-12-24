import { SKIN_COLOUR, type Piece, type PieceStyle } from "../config/clothes";
import { mainColour } from "./look";

/**
 * Draws the clothes designs. Everything is measured on VRoid's own garment templates:
 *   top     1024 × 2048: the front of a T-shirt laid flat, and its back 1024 lower
 *   bottom  1024 × 1024: both legs unrolled, front panels between x 262 and 764
 *   shoes   512 × 512:   one trainer unfolded around its toe, soles above it
 */
type Ctx = CanvasRenderingContext2D;
export const TEMPLATE: Record<Piece, { width: number; height: number }> = {
  top: { width: 1024, height: 2048 },
  bottom: { width: 1024, height: 1024 },
  shoes: { width: 512, height: 512 },
};

/** Deterministic "random", so a pattern looks the same every time it's drawn. */
function seeded(seed: number) {
  let n = seed;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}

function polygon(ctx: Ctx, points: [number, number][]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Mixes black (amount < 0) or white (> 0) into a hex colour. */
function shade(hex: string, amount: number) {
  const to = amount < 0 ? 0 : 255;
  const mixed = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - Math.abs(amount)) + to * Math.abs(amount)));
  return `rgb(${mixed.join(",")})`;
}

function camo(ctx: Ctx, w: number, h: number, color: string, accent: string) {
  const random = seeded(77);
  for (const fill of [shade(color, -0.35), accent, shade(color, -0.6)]) {
    ctx.fillStyle = fill;
    for (let i = 0; i < (w * h) / 26000; i++) {
      let x = random() * w;
      let y = random() * h;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        ctx.moveTo(x, y);
        ctx.ellipse(x, y, 22 + random() * 34, 12 + random() * 18, random() * Math.PI, 0, Math.PI * 2);
        x += (random() - 0.5) * 80;
        y += (random() - 0.5) * 46;
      }
      ctx.fill();
    }
  }
}

function check(ctx: Ctx, w: number, h: number, color: string, accent: string, step: number) {
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.5;
  for (let x = 0; x < w; x += step) ctx.fillRect(x, 0, step * 0.36, h);
  for (let y = 0; y < h; y += step) ctx.fillRect(0, y, w, step * 0.36);
  ctx.fillStyle = shade(color, -0.6);
  ctx.globalAlpha = 0.7;
  for (let x = step * 0.66; x < w; x += step) ctx.fillRect(x, 0, step * 0.06, h);
  for (let y = step * 0.66; y < h; y += step) ctx.fillRect(0, y, w, step * 0.06);
  ctx.globalAlpha = 1;
}

/** One side of the tee (1024 × 1024): sleeves left of x 233 and right of 791. */
function drawTopSide(ctx: Ctx, style: PieceStyle, color: string, back: boolean) {
  const { design, accent } = style;
  /** Draws on both sleeves, with x running up the arm from the cuff and y along the cuff. */
  const sleeves = (draw: () => void) => {
    for (const side of [1, -1]) {
      ctx.save();
      if (side < 0) {
        ctx.translate(1024, 0);
        ctx.scale(-1, 1);
      }
      ctx.beginPath();
      ctx.rect(0, 150, 233, 340);
      ctx.clip();
      ctx.translate(42, 270);
      ctx.rotate(-Math.atan2(68, 185));
      draw();
      ctx.restore();
    }
  };
  ctx.fillStyle = accent;
  switch (design) {
    case "stripes":
      for (let y = 300; y < 800; y += 58) ctx.fillRect(233, y, 558, 24);
      sleeves(() => {
        for (let x = 34; x < 260; x += 58) ctx.fillRect(x, -120, 24, 460);
      });
      break;
    case "band":
      ctx.fillRect(233, 392, 558, 86);
      ctx.fillRect(233, 366, 558, 10);
      ctx.fillRect(233, 494, 558, 10);
      break;
    case "block":
      ctx.fillRect(0, 0, 1024, 440);
      ctx.fillStyle = shade(color, -0.45);
      ctx.fillRect(233, 440, 558, 12);
      break;
    case "raglan":
      polygon(ctx, [[418, 150], [0, 150], [0, 520], [233, 520], [233, 462]]);
      ctx.fill();
      polygon(ctx, [[606, 150], [1024, 150], [1024, 520], [791, 520], [791, 462]]);
      ctx.fill();
      break;
    case "wave": {
      if (back) {
        ctx.fillRect(452, 262, 120, 10);
        break;
      }
      // A low sun over three waves, in a circle on the chest.
      ctx.save();
      ctx.beginPath();
      ctx.arc(512, 430, 118, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = shade(accent, 0.55);
      ctx.fillRect(390, 300, 244, 260);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(512, 440, 66, 0, Math.PI * 2);
      ctx.fill();
      ["#5b93b8", "#35638f", "#1f3b63"].forEach((sea, i) => {
        const y0 = 440 + i * 34;
        ctx.fillStyle = sea;
        ctx.beginPath();
        ctx.moveTo(380, 560);
        for (let x = 380; x <= 644; x += 4) ctx.lineTo(x, y0 + Math.sin(x / 21 + i * 2.1) * 9);
        ctx.lineTo(644, 560);
        ctx.fill();
      });
      ctx.restore();
      break;
    }
    case "jersey":
      ctx.fillRect(233, 440, 34, 420);
      ctx.fillRect(757, 440, 34, 420);
      sleeves(() => ctx.fillRect(0, -120, 40, 460));
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${back ? 300 : 170}px "Arial Black", Impact, sans-serif`;
      ctx.fillText("05", 512, back ? 500 : 440);
      break;
    case "check":
      check(ctx, 1024, 1024, color, accent, 92);
      break;
    case "tiedye": {
      // Rings of dye spreading from the chest, with uneven edges.
      const random = seeded(12);
      ctx.lineWidth = 30;
      ctx.strokeStyle = accent;
      for (let r = 40; r < 640; r += 74) {
        const [a, b] = [random() * 6, random() * 6];
        ctx.globalAlpha = 0.55 + random() * 0.35;
        ctx.beginPath();
        for (let t = 0; t <= 6.3; t += 0.04) {
          const rr = r + Math.sin(t * 9 + a) * 13 + Math.sin(t * 23 + b) * 7;
          const x = 512 + Math.cos(t) * rr;
          const y = 470 + Math.sin(t) * rr;
          if (t) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "camo":
      camo(ctx, 1024, 1024, color, accent);
      break;
  }
  // Collar and hem stitching, so a plain tee isn't one flat shape.
  ctx.strokeStyle = shade(color, -0.4);
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (back) ctx.ellipse(512, 160, 122, 90, 0, 0, Math.PI);
  else ctx.ellipse(512, 160, 116, 108, 0, 0, Math.PI);
  ctx.moveTo(233, 818);
  ctx.lineTo(791, 818);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawBottom(ctx: Ctx, style: PieceStyle, color: string) {
  const { design, accent } = style;
  switch (design) {
    case "denim": {
      const random = seeded(5);
      // Twill, then wear on the thighs and knees, then the stitching.
      for (let i = 0; i < 9000; i++) {
        ctx.fillStyle = random() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.10)";
        ctx.fillRect(random() * 1024, random() * 1024, 1.5, 6 + random() * 16);
      }
      for (const x of [372, 652]) {
        for (const [y, r, a] of [[330, 190, 0.34], [600, 110, 0.24]]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(0.42, 1);
          const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
          fade.addColorStop(0, `rgba(255,255,255,${a})`);
          fade.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = fade;
          ctx.fillRect(-r, -r, r * 2, r * 2);
          ctx.restore();
        }
      }
      ctx.strokeStyle = "#c98b45";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([9, 5]);
      ctx.beginPath();
      for (const x of [250, 274, 752, 776]) {
        ctx.moveTo(x, 100);
        ctx.lineTo(x, 960);
      }
      for (const y of [62, 90, 940]) {
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case "track":
      ctx.fillStyle = accent;
      for (const x of [262, 764]) {
        ctx.fillRect(x - 26, 95, 18, 930);
        ctx.fillRect(x + 8, 95, 18, 930);
      }
      break;
    case "check":
      check(ctx, 1024, 1024, color, accent, 70);
      break;
    case "camo":
      camo(ctx, 1024, 1024, color, accent);
      break;
  }
}

function drawShoes(ctx: Ctx, style: PieceStyle) {
  const { design, accent } = style;
  ctx.fillStyle = ctx.strokeStyle = accent;
  if (design === "sole") {
    ctx.fillRect(130, 48, 340, 134);
    // The sole's edge runs round the outside of the unfolded shoe.
    ctx.lineWidth = 44;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(24, 214);
    ctx.lineTo(178, 478);
    ctx.quadraticCurveTo(256, 530, 334, 478);
    ctx.lineTo(488, 214);
    ctx.stroke();
  } else if (design === "laces") {
    ctx.fillRect(222, 292, 70, 118);
    ctx.fillRect(72, 0, 368, 48);
  }
}

/** Paints a whole garment template: the main colour, then its design. */
export function drawPiece(ctx: Ctx, piece: Piece, style: PieceStyle) {
  const { width, height } = TEMPLATE[piece];
  const color = mainColour(piece, style);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  if (piece === "bottom") return drawBottom(ctx, style, color);
  if (piece === "shoes") return drawShoes(ctx, style);
  for (const back of [false, true]) {
    ctx.save();
    ctx.translate(0, back ? 1024 : 0);
    ctx.beginPath();
    ctx.rect(0, 0, 1024, 1024);
    ctx.clip();
    drawTopSide(ctx, style, color, back);
    ctx.restore();
  }
}

const TEE = "M414 176 Q440 250 512 250 Q584 250 611 176 L975 264 Q985 270 982 284 L914 455 L791 455 L791 842 Q512 815 233 842 L233 455 L110 455 L42 284 Q40 270 50 264 Z";
const TROUSERS = "M296 55 L728 55 L772 280 L748 962 L556 962 L513 330 L470 962 L278 962 L254 280 Z";
const SHOE_UPPER = "M60 210 Q72 150 128 158 Q160 190 208 178 Q262 262 392 282 Q462 296 462 344 L60 344 Z";
const SHOE_SOLE = "M46 338 L470 338 Q480 392 430 394 L74 394 Q44 392 46 338 Z";

const FOOT = "M150 96 L262 96 Q262 196 318 242 Q376 288 432 312 Q474 332 468 366 Q462 394 420 394 L330 392 Q280 366 232 384 Q196 400 146 392 Q104 382 110 326 Q118 280 142 232 Q154 180 150 96 Z";

function drawBareFoot(ctx: Ctx) {
  const foot = new Path2D(FOOT);
  ctx.fillStyle = SKIN_COLOUR;
  ctx.fill(foot);
  ctx.strokeStyle = shade(SKIN_COLOUR, -0.45);
  ctx.lineWidth = 9;
  ctx.stroke(foot);
  // The big toe and its nail, and the ankle.
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(392, 350);
  ctx.quadraticCurveTo(410, 372, 398, 392);
  ctx.moveTo(182, 226);
  ctx.quadraticCurveTo(204, 210, 220, 232);
  ctx.stroke();
  ctx.fillStyle = shade(SKIN_COLOUR, 0.5);
  ctx.beginPath();
  ctx.ellipse(446, 340, 17, 9, 0.7, 0, Math.PI * 2);
  ctx.fill();
}

/** A small picture of a piece, laid flat, filling a `size` × `size` canvas. */
export function drawThumbnail(ctx: Ctx, piece: Piece, style: PieceStyle, size: number) {
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.scale(size / (piece === "shoes" ? 512 : 1024), size / (piece === "shoes" ? 512 : 1024));
  ctx.lineJoin = "round";
  if (style.design === "barefoot") drawBareFoot(ctx);
  else if (piece === "shoes") {
    const upper = new Path2D(SHOE_UPPER);
    const sole = new Path2D(SHOE_SOLE);
    ctx.fillStyle = mainColour(piece, style);
    ctx.fill(upper);
    ctx.fillStyle = style.design === "sole" ? style.accent : shade(mainColour(piece, style), 0.25);
    ctx.fill(sole);
    ctx.strokeStyle = style.design === "laces" ? style.accent : shade(mainColour(piece, style), -0.3);
    ctx.lineWidth = 11;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(214 + i * 34, 200 + i * 20);
      ctx.lineTo(194 + i * 34, 244 + i * 16);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(140,140,145,0.75)";
    ctx.lineWidth = 6;
    ctx.stroke(upper);
    ctx.stroke(sole);
  } else {
    const outline = new Path2D(piece === "top" ? TEE : TROUSERS);
    ctx.save();
    ctx.clip(outline);
    drawPiece(ctx, piece, style);
    ctx.restore();
    ctx.strokeStyle = "rgba(140,140,145,0.75)";
    ctx.lineWidth = 12;
    ctx.stroke(outline);
  }
  ctx.restore();
}
