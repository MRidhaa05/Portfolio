import { createCanvasTexture } from "@/shared/three";

export const RAINBOW = ["#ff3d7f", "#ff8a3d", "#ffe14d", "#5ef08a", "#5ad1ff", "#8a6bff"];

/** Keycaps lit with a left-to-right rainbow, on a transparent background. */
export function createKeysTexture() {
  const w = 512;
  const h = 144;
  return createCanvasTexture(w, h, (ctx) => {
    const glow = ctx.createLinearGradient(0, 0, w, 0);
    RAINBOW.forEach((c, i) => glow.addColorStop(i / (RAINBOW.length - 1), c));
    const rows = 5;
    const cols = 15;
    const gap = 4;
    const kw = (w - gap * (cols + 1)) / cols;
    const kh = (h - gap * (rows + 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wide = r === 4 && c >= 4 && c <= 9; // space bar
        if (r === 4 && c > 4 && c <= 9) continue;
        const x = gap + c * (kw + gap);
        const y = gap + r * (kh + gap);
        const width = wide ? kw * 6 + gap * 5 : kw;
        ctx.fillStyle = "#26272d";
        ctx.fillRect(x, y, width, kh);
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x, y + kh - 4, width, 3); // light leaking under each cap
        ctx.fillRect(x + width / 2 - 4, y + kh / 2 - 2, 8, 4); // legend
        ctx.globalAlpha = 1;
      }
    }
  });
}
