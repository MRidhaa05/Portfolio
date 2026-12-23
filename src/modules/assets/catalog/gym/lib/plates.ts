import * as THREE from "three";

/**
 * Olympic plates (metres). Bumpers are all 45 cm across — the weight shows in their
 * thickness and in the competition colours (25 red, 20 blue, 15 yellow, 10 green);
 * the small change plates are thinner and smaller.
 */
export const PLATES = {
  25: { radius: 0.225, thickness: 0.066, color: "#c8282c" },
  20: { radius: 0.225, thickness: 0.056, color: "#1f5fb4" },
  15: { radius: 0.225, thickness: 0.045, color: "#e3b61f" },
  10: { radius: 0.225, thickness: 0.035, color: "#2f8f3e" },
  5: { radius: 0.115, thickness: 0.03, color: "#eeeeea" },
  2.5: { radius: 0.095, thickness: 0.024, color: "#1b1b1e" },
} as const;
export type PlateKg = keyof typeof PLATES;

/** The face of a plate: "25 KG" moulded in white (black on the white plate). Cached per weight. */
const faces = new Map<number, THREE.CanvasTexture>();
export function plateFace(kg: PlateKg) {
  let texture = faces.get(kg);
  if (texture || typeof document === "undefined") return texture ?? null;
  const { color } = PLATES[kg];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  // Moulded rings and a slightly darker inner band, like real bumper faces.
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 3;
  for (const r of [122, 92, 50]) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const ink = kg === 5 ? "#1b1b1e" : "#f4f4f0";
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 34px system-ui, sans-serif";
  ctx.fillText(`${kg} KG`, 128, 128 - 72);
  ctx.save();
  ctx.translate(128, 128 + 72);
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.fillText(`${Math.round(kg * 2.20462)} LB`, 0, 0);
  ctx.restore();
  texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  faces.set(kg, texture);
  return texture;
}
