import { createRandom } from "@/shared/lib";
import { createCanvasTexture } from "@/shared/three";
import { CHESS_RUG } from "./rugGeometry";

const W = 1350;
const H = Math.round((W * CHESS_RUG.width) / CHESS_RUG.length);

const WOOL = { greige: "#a9a196", stone: "#968e84", sand: "#b9b0a2", slate: "#7f776e", ivory: "#e4ddd0" } as const;

/** Large quiet blocks, as fractions of the rug: x, y, width, height. */
const BLOCKS: [number, number, number, number, string][] = [
  [0, 0, 0.36, 0.62, WOOL.sand],
  [0.36, 0, 0.64, 0.3, WOOL.greige],
  [0.36, 0.3, 0.42, 0.7, WOOL.stone],
  [0.78, 0.3, 0.22, 0.42, WOOL.sand],
  [0.78, 0.72, 0.22, 0.28, WOOL.slate],
  [0, 0.62, 0.36, 0.38, WOOL.greige],
];
/** Slim woven lines between them: from x, y to x, y. */
const LINES = [[0.36, 0, 0.36, 1], [0.78, 0.3, 0.78, 1], [0, 0.62, 0.36, 0.62], [0.36, 0.3, 1, 0.3], [0.78, 0.72, 1, 0.72]] as const;

/** A modern flat-woven wool rug: warm greys in big blocks, with ivory lines and a dark bound edge. */
export function createRugPicture() {
  const random = createRandom(41);
  return createCanvasTexture(W, H, (ctx) => {
    for (const [x, y, w, h, colour] of BLOCKS) {
      ctx.fillStyle = colour;
      ctx.fillRect(x * W, y * H, w * W + 1, h * H + 1);
    }
    ctx.strokeStyle = WOOL.ivory;
    ctx.lineWidth = 7;
    for (const [x0, y0, x1, y1] of LINES) {
      ctx.beginPath();
      ctx.moveTo(x0 * W, y0 * H);
      ctx.lineTo(x1 * W, y1 * H);
      ctx.stroke();
    }
    // Yarn: rows of short stitches, each a touch lighter or darker, over slow changes in the dye.
    for (let y = 0; y < H; y += 5) {
      ctx.fillStyle = random() < 0.5 ? "rgba(255,250,240,0.05)" : "rgba(40,30,20,0.05)";
      ctx.fillRect(0, y, W, 5);
      for (let x = (y % 10) - 10; x < W; x += 12) {
        const shade = random() - 0.5;
        ctx.fillStyle = shade > 0 ? `rgba(255,250,240,${shade * 0.3})` : `rgba(35,28,22,${-shade * 0.34})`;
        ctx.fillRect(x, y, 11, 4);
      }
      ctx.fillStyle = "rgba(35,28,22,0.1)";
      ctx.fillRect(0, y + 4, W, 1);
    }
    ctx.strokeStyle = "#4a4745";
    ctx.lineWidth = 22;
    ctx.strokeRect(0, 0, W, H);
  });
}
