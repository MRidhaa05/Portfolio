import { createRandom } from "@/shared/lib";
import { createCanvasTexture } from "@/shared/three";
import { CHESS_RUG } from "./rugGeometry";

/** Pixels per metre of rug. */
const SCALE = 480;
const W = Math.round(CHESS_RUG.length * SCALE);
const H = Math.round(CHESS_RUG.width * SCALE);

type Rgb = readonly [number, number, number];
const NAVY: Rgb = [33, 40, 58];
const TAUPE: Rgb = [128, 112, 95];
const IVORY: Rgb = [212, 201, 181];
const OAT: Rgb = [181, 163, 137];
const COGNAC: Rgb = [134, 80, 54];

/** Bands of colour from the window side to the room side: where each one ends (metres along the flow). */
const BANDS: { to: number; wool: Rgb; ridged?: boolean }[] = [
  { to: 0.3, wool: NAVY },
  { to: 0.52, wool: TAUPE, ridged: true },
  { to: 1.12, wool: IVORY, ridged: true },
  { to: 1.38, wool: OAT },
  { to: 1.5, wool: COGNAC },
  { to: 1.7, wool: IVORY, ridged: true },
  { to: 9, wool: NAVY },
];
/** Spacing of the carved ridges, and half the width of the groove between two colours. */
const RIDGE = 0.042;
const GROOVE = 0.009;

const table = (count: number, value: (metres: number) => number) => Float32Array.from({ length: count }, (_, i) => value(i / SCALE));
const { sin, cos, sqrt } = Math;

/**
 * The curves everything follows, like dunes: how far across the rug a point lies, in metres, is
 *   y + 0.2 sin(2.1x + 0.5) + 0.07 sin(4.3x - 1.6y + 1.2) + 0.12 (x - 1.35)
 * Worked out per column and per row first, because there are over a million points.
 */
function createFlow() {
  const swell = table(W, (x) => 0.2 * sin(x * 2.1 + 0.5) + (x - 1.35) * 0.12);
  const swellSlope = table(W, (x) => 0.42 * cos(x * 2.1 + 0.5) + 0.12);
  const [sinX, cosX] = [table(W, (x) => sin(x * 4.3 + 1.2)), table(W, (x) => cos(x * 4.3 + 1.2))];
  const [sinY, cosY] = [table(H, (y) => sin(y * 1.6)), table(H, (y) => cos(y * 1.6))];
  return {
    at: (px: number, py: number) => py / SCALE + swell[px] + 0.07 * (sinX[px] * cosY[py] - cosX[px] * sinY[py]),
    slope: (px: number, py: number) => {
      const ripple = 0.07 * (cosX[px] * cosY[py] + sinX[px] * sinY[py]);
      const [dx, dy] = [swellSlope[px] + 4.3 * ripple, 1 - 1.6 * ripple];
      return sqrt(dx * dx + dy * dy);
    },
  };
}

/**
 * A modern hand-tufted rug: flowing bands in the room's own colours (the navy curtains, the
 * leather, the oak), with carved lines between and along them. The carving is painted as light and shade.
 */
export function createRugPicture() {
  const random = createRandom(41);
  const flow = createFlow();
  // Slow changes in the dye, so large areas aren't flat.
  const [dyeX, dyeY] = [table(W, (x) => sin(x * 5.1 + 0.8) + 0.6 * sin(x * 2.3)), table(H, (y) => sin(y * 6.2) + 0.6 * sin(y * 2.9 + 1))];
  return createCanvasTexture(W, H, (ctx) => {
    const image = ctx.createImageData(W, H);
    const { data } = image;
    let yarn = 0;
    for (let py = 0; py < H; py++) {
      const y = py / SCALE;
      for (let px = 0; px < W; px++) {
        const x = px / SCALE;
        const f = flow.at(px, py);
        let i = 0;
        while (f >= BANDS[i].to) i++;
        const { wool, ridged } = BANDS[i];

        let light = 1 + 0.02 * dyeX[px] * dyeY[py];
        if (ridged) light += 0.07 * sin((f / RIDGE) * Math.PI * 2) - 0.03;
        // Distance to the nearest change of colour: dark in the cut, lit on the lip that faces the window.
        const slope = flow.slope(px, py);
        const before = i ? (f - BANDS[i - 1].to) / slope : 1;
        const after = (BANDS[i].to - f) / slope;
        const cut = Math.min(before, after);
        if (cut < GROOVE) light *= 0.55 + 0.45 * (cut / GROOVE) ** 2;
        else if (cut < GROOVE * 2.4) light += (before < after ? 0.09 : -0.05) * (1 - (cut - GROOVE) / (GROOVE * 1.4));
        // The pile rolls over at the edges.
        const edge = Math.min(x, y, CHESS_RUG.length - x, CHESS_RUG.width - y);
        if (edge < 0.022) light *= 0.72 + 0.28 * sqrt(edge / 0.022);
        // Tufts, a little over a pixel wide.
        yarn = yarn * 0.45 + (random() - 0.5) * 0.17;
        light += yarn;

        const at = (py * W + px) * 4;
        for (let c = 0; c < 3; c++) data[at + c] = wool[c] * light;
        data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  });
}
