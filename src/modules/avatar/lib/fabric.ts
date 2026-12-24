import * as THREE from "three";
import type { Piece, PieceStyle } from "../config/clothes";
import { drawPiece, TEMPLATE } from "./designs";
import { mainColour } from "./look";

/** Finished textures kept per garment; choosing colours freely would otherwise pile them up. */
const KEEP = 10;
const finished = new WeakMap<THREE.Texture, Map<string, THREE.CanvasTexture>>();
const shading = new WeakMap<THREE.Texture, HTMLCanvasElement>();

function canvasLike(image: { width: number; height: number }) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  return canvas;
}

/**
 * The garment's own folds and seams, as grey to multiply over a new colour (relative to the
 * fabric's average brightness, so it works for black cloth too). Keeps the cut-out shape.
 */
function shadingOf(texture: THREE.Texture) {
  const cached = shading.get(texture);
  if (cached) return cached;
  const image = texture.image as CanvasImageSource & { width: number; height: number };
  const canvas = canvasLike(image);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const brightness = (i: number) => 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  let sum = 0;
  let n = 0;
  for (let i = 0; i < px.length; i += 16) {
    if (px[i + 3] < 8) continue;
    sum += brightness(i);
    n++;
  }
  const mean = Math.max(4, sum / Math.max(1, n));
  for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = 255 * Math.min(1, Math.max(0.35, 0.58 + 0.38 * (brightness(i) / mean)));
  ctx.putImageData(data, 0, 0);
  shading.set(texture, canvas);
  return canvas;
}

/** A garment's texture repainted in a new style. */
export function paintFabric(texture: THREE.Texture, piece: Piece, style: PieceStyle): THREE.Texture {
  let kept = finished.get(texture);
  if (!kept) finished.set(texture, (kept = new Map()));
  const key = [style.design, mainColour(piece, style), style.design === "plain" ? "" : style.accent].join();
  const cached = kept.get(key);
  if (cached) {
    // Most recently used goes last.
    kept.delete(key);
    kept.set(key, cached);
    return cached;
  }
  const folds = shadingOf(texture);
  const canvas = canvasLike(folds);
  const ctx = canvas.getContext("2d")!;
  ctx.save();
  ctx.scale(canvas.width / TEMPLATE[piece].width, canvas.height / TEMPLATE[piece].height);
  drawPiece(ctx, piece, style);
  ctx.restore();
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(folds, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(folds, 0, 0);

  const painted = new THREE.CanvasTexture(canvas);
  painted.colorSpace = texture.colorSpace;
  painted.flipY = texture.flipY;
  painted.wrapS = texture.wrapS;
  painted.wrapT = texture.wrapT;
  painted.anisotropy = 4;
  kept.set(key, painted);
  if (kept.size > KEEP) {
    // (If something still wears it, three.js simply uploads it again.)
    const [oldest, unused] = kept.entries().next().value!;
    unused.dispose();
    kept.delete(oldest);
  }
  return painted;
}
