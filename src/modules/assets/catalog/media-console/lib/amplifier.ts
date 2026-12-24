import * as THREE from "three";
import { createCanvasTexture } from "@/shared/three";
import { createParts } from "../../../lib/parts";
import { AMP } from "./dimensions";

const { width: W, height: H, depth: D, feet: FEET } = AMP;
const FRONT = D / 2;
const MID = FEET + (H - FEET) / 2;
/** The window with the two meters. */
export const METERS = { x: -0.065, y: MID + 0.017, z: FRONT + 0.0008, width: 0.2, height: 0.056 } as const;
const VOLUME = { x: 0.135, y: MID + 0.008 };
/** Small knobs along the bottom. */
const KNOBS = [-0.15, -0.105, -0.06, -0.015];
const KNOB_Y = MID - 0.034;

/** A knob or button facing the front: [x, y], radius, how far it stands out. */
function dial(parts: ReturnType<typeof createParts>, [x, y]: [number, number], radius: number, length: number, segments = 32) {
  parts.turned([[radius, 0], [radius * 0.96, length - 0.001], [radius * 0.9, length], [0, length]], [x, y, FRONT], segments);
}

/** Brushed metal: the front plate and its knobs. */
export function createAmpMetal() {
  const metal = createParts();
  metal.box([W, H - FEET, 0.01], [0, MID, FRONT - 0.005], 0.002);
  dial(metal, [VOLUME.x, VOLUME.y], 0.031, 0.026, 48);
  for (const x of KNOBS) dial(metal, [x, KNOB_Y], 0.0095, 0.015);
  for (const x of [0.03, 0.05]) metal.box([0.004, 0.014, 0.012], [x, KNOB_Y, FRONT + 0.006], 0.001);
  return metal.merge();
}

/** Black: the case with its cooling slots, feet, meter surround and the marks on the knobs. */
export function createAmpBlack() {
  const black = createParts();
  black.box([W - 0.012, H - FEET - 0.008, D - 0.012], [0, MID, -0.006], 0.003);
  for (const x of [-1, 1]) for (const z of [-1, 1]) black.add(new THREE.CylinderGeometry(0.018, 0.016, FEET + 0.002, 24), [x * (W / 2 - 0.045), FEET / 2, z * (D / 2 - 0.045)]);
  // Raised bars on the lid: the gaps between them are the vents.
  for (const side of [-1, 1]) for (let i = 0; i < 16; i++) black.add(new THREE.BoxGeometry(0.005, 0.004, 0.15), [side * 0.095 + (i - 7.5) * 0.0098, H - 0.003, -0.02]);
  black.box([METERS.width + 0.008, METERS.height + 0.008, 0.002], [METERS.x, METERS.y, FRONT - 0.0005], 0.0008);
  black.turned([[0.0345, 0], [0.0345, 0.0012], [0, 0.0012]], [VOLUME.x, VOLUME.y, FRONT], 48);
  black.box([0.0025, 0.014, 0.001], [VOLUME.x - 0.011, VOLUME.y + 0.014, FRONT + 0.0262], 0.0004);
  for (const x of KNOBS) black.box([0.0015, 0.007, 0.001], [x, KNOB_Y + 0.004, FRONT + 0.0152], 0.0004);
  black.turned([[0.0055, 0], [0.005, 0.002], [0, 0.002]], [0.088, KNOB_Y, FRONT], 20); // headphone socket
  return black.merge();
}

/** Two softly lit meters, left and right. */
export function createMeterTexture() {
  const [w, h] = [800, 224];
  return createCanvasTexture(w, h, (ctx) => {
    ctx.fillStyle = "#0c0b0a";
    ctx.fillRect(0, 0, w, h);
    [0, 1].forEach((i) => {
      const x = 10 + i * 395;
      const cx = x + 192;
      const cy = 262;
      const light = ctx.createRadialGradient(cx, 190, 20, cx, 130, 240);
      light.addColorStop(0, "#ffe2a6");
      light.addColorStop(1, "#c98a3a");
      ctx.fillStyle = light;
      ctx.fillRect(x, 10, 385, 204);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, 10, 385, 204);
      ctx.clip();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#2a1c0e";
      ctx.beginPath();
      ctx.arc(cx, cy, 172, -Math.PI * 0.8, -Math.PI * 0.36);
      ctx.stroke();
      ctx.strokeStyle = "#a8261c";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(cx, cy, 172, -Math.PI * 0.36, -Math.PI * 0.2);
      ctx.stroke();
      for (let k = 0; k <= 10; k++) {
        const a = -Math.PI * (0.8 - k * 0.06);
        const long = k % 2 === 0 ? 26 : 15;
        ctx.lineWidth = 4;
        ctx.strokeStyle = k > 7 ? "#a8261c" : "#2a1c0e";
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 172, cy + Math.sin(a) * 172);
        ctx.lineTo(cx + Math.cos(a) * (172 + long), cy + Math.sin(a) * (172 + long));
        ctx.stroke();
      }
      ctx.fillStyle = "#2a1c0e";
      ctx.textAlign = "center";
      ctx.font = "700 30px system-ui, sans-serif";
      ctx.fillText("VU", cx, 160);
      ctx.font = "600 20px system-ui, sans-serif";
      ctx.fillText(i ? "RIGHT" : "LEFT", cx, 198);
      const needle = -Math.PI * (i ? 0.58 : 0.62);
      ctx.strokeStyle = "#17100a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(needle) * 190, cy + Math.sin(needle) * 190);
      ctx.stroke();
      ctx.restore();
    });
  });
}
