import { createRandom } from "@/shared/lib";
import { createCanvasTexture, drawWoodGrain } from "@/shared/three";

/** Soft round smudge (chalk on the wood, plate scuffs on the rubber). */
function smudge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("ALPHA", String(alpha)));
  g.addColorStop(1, color.replace("ALPHA", "0"));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/**
 * Oak lifting surface (1.2 × 2.3 m): eight planks running front to back with dark
 * seams, a varnish sheen left to the material, and chalk where feet and hands go.
 * Canvas x = across the platform, canvas y = front to back.
 */
export function createPlatformWoodTexture(barAt = 0.5) {
  const W = 512;
  const H = 1024;
  return createCanvasTexture(W, H, (ctx) => {
    const random = createRandom(71);
    const planks = 8;
    const pw = W / planks;
    for (let i = 0; i < planks; i++) {
      const tone = ["#c99a62", "#d4a86f", "#bf8f58", "#cfa167"][i % 4];
      drawWoodGrain(ctx, i * pw, 0, pw, H, { base: tone, grain: "#8a5e33", seed: 90 + i, density: 14, vertical: true });
      // Butt joint somewhere along each plank
      const joint = H * (0.25 + random() * 0.5);
      ctx.fillStyle = "rgba(40, 24, 10, 0.55)";
      ctx.fillRect(i * pw, joint, pw, 2);
    }
    ctx.fillStyle = "rgba(35, 20, 8, 0.7)";
    for (let i = 1; i < planks; i++) ctx.fillRect(i * pw - 1, 0, 2, H);
    // Chalk where the feet stand (just behind the bar) and where the hands are.
    const barY = H * barAt;
    for (const x of [W * 0.38, W * 0.62]) smudge(ctx, x, barY + 70, 60, "rgba(255,255,255,ALPHA)", 0.22);
    for (const x of [W * 0.18, W * 0.82]) smudge(ctx, x, barY, 45, "rgba(255,255,255,ALPHA)", 0.28);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.05 + random() * 0.12})`;
      ctx.fillRect(W * (0.15 + random() * 0.7), barY + (random() - 0.4) * 260, 2, 2);
    }
    // Gentle darkening towards the edges (years of use in the middle)
    const v = ctx.createLinearGradient(0, 0, W, 0);
    v.addColorStop(0, "rgba(60,35,15,0.18)");
    v.addColorStop(0.2, "rgba(60,35,15,0)");
    v.addColorStop(0.8, "rgba(60,35,15,0)");
    v.addColorStop(1, "rgba(60,35,15,0.18)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  });
}

/**
 * Drop-zone rubber (0.56 × 2.3 m): dark charcoal with grey EPDM flecks, two tiles
 * with a seam, and lighter scuffed rings where the plates land.
 * `plateY` = where the plates touch down, as a fraction down the texture.
 */
export function createPlatformRubberTexture(seed: number, plateY = 0.5) {
  const W = 256;
  const H = 1024;
  return createCanvasTexture(W, H, (ctx) => {
    const random = createRandom(seed);
    ctx.fillStyle = "#2a2c30";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      const shade = 70 + Math.floor(random() * 90);
      ctx.fillStyle = `rgba(${shade},${shade},${shade + 6},${0.18 + random() * 0.32})`;
      ctx.fillRect(random() * W, random() * H, 1 + random() * 1.6, 1 + random() * 1.6);
    }
    // Tile seam across the middle and a bevelled outline
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, H / 2 - 1.5, W, 3);
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
    // Plates hit here hundreds of times: a worn, slightly glossy patch with scuffs.
    const y = H * plateY;
    smudge(ctx, W / 2, y, 120, "rgba(150,150,155,ALPHA)", 0.22);
    ctx.strokeStyle = "rgba(170,170,175,0.18)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      const sx = W * (0.2 + random() * 0.6);
      const sy = y + (random() - 0.5) * 140;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (random() - 0.5) * 50, sy + (random() - 0.5) * 18);
      ctx.stroke();
    }
  });
}
