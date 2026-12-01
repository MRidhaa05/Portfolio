import * as THREE from "three";
import { createRandom } from "@/shared/lib";

export interface WoodGrainOptions {
  /** Base wood colour. */
  base: string;
  /** Darker grain line colour. */
  grain: string;
  /** Same seed = same pattern on every load. */
  seed?: number;
  /** Number of grain lines across the area. */
  density?: number;
  /** Grain runs top-to-bottom instead of left-to-right. */
  vertical?: boolean;
}

/**
 * Paints procedural wood grain into a rectangle of a 2D canvas.
 * Exported separately so composite textures (e.g. a chessboard made of
 * alternating woods) can reuse it.
 */
export function drawWoodGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  { base, grain, seed = 1, density = 40, vertical = false }: WoodGrainOptions,
) {
  const random = createRandom(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.translate(x, y);
  if (vertical) {
    ctx.translate(width, 0);
    ctx.rotate(Math.PI / 2);
    [width, height] = [height, width];
  }

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = grain;
  ctx.lineCap = "round";
  const lines = Math.max(4, Math.round((density * height) / 256));
  for (let i = 0; i < lines; i++) {
    const y0 = random() * height;
    const amplitude = 0.5 + random() * (height / 60);
    const frequency = (0.004 + random() * 0.012) * (512 / Math.max(width, 1));
    const phase = random() * Math.PI * 2;
    ctx.globalAlpha = 0.06 + random() * 0.2;
    ctx.lineWidth = 0.4 + random() * (height / 160);
    ctx.beginPath();
    for (let px = -4; px <= width + 4; px += 4) {
      const py = y0 + Math.sin(px * frequency + phase) * amplitude + Math.sin(px * frequency * 0.27) * amplitude * 2;
      if (px === -4) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Fine pores
  ctx.fillStyle = grain;
  for (let i = 0; i < (width * height) / 900; i++) {
    ctx.globalAlpha = 0.05 + random() * 0.1;
    ctx.fillRect(random() * width, random() * height, 1 + random() * 3, 0.6);
  }

  ctx.restore();
}

/** Creates an sRGB canvas texture sized `width` x `height` and lets you paint into it. */
export function createCanvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not supported in this browser");
  paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A tileable-looking wood texture. Remember to dispose it when you're done. */
export function createWoodTexture(
  options: WoodGrainOptions & { size?: number; repeat?: [number, number] },
): THREE.CanvasTexture {
  const size = options.size ?? 512;
  const texture = createCanvasTexture(size, size, (ctx) => drawWoodGrain(ctx, 0, 0, size, size, options));
  if (options.repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...options.repeat);
  }
  return texture;
}
