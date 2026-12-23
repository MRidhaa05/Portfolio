import * as THREE from "three";

/**
 * Real rubber hex dumbbell proportions (metres). The grip is the same on every
 * dumbbell; the heads grow with the weight — heavier ones are both taller and
 * thicker, as in any gym (5 kg ≈ 28 cm long with 11 cm heads, 30 kg ≈ 38 cm with 20 cm heads).
 * Head size scales with the cube root of the weight, since the iron in each head
 * grows in all three directions.
 */
export const GRIP = { length: 0.135, radius: 0.0165 } as const;
const COLLAR = { length: 0.012, radius: 0.026 } as const;

export function dumbbellSize(kg: number) {
  const k = Math.cbrt(kg);
  const head = 0.064 * k; // height across the hex flats
  const thickness = 0.036 * k; // each head, along the bar
  const length = GRIP.length + 2 * (COLLAR.length + thickness);
  return { head, thickness, length, collar: COLLAR };
}

/** "20" or "7.5": the number moulded into the end of each head. Cached per weight. */
const labels = new Map<number, THREE.CanvasTexture>();
export function dumbbellLabel(kg: number) {
  let texture = labels.get(kg);
  if (texture || typeof document === "undefined") return texture ?? null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#141518";
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5b5e64";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#e9e9e6";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const text = String(kg);
  ctx.font = `700 ${text.length > 2 ? 40 : 54}px system-ui, sans-serif`;
  ctx.fillText(text, 64, 58);
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillText("KG", 64, 96);
  texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  labels.set(kg, texture);
  return texture;
}
