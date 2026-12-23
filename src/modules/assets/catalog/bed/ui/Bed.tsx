"use client";

import type * as THREE from "three";
import { Model } from "../../../lib/Model";
import { preloadModel } from "../../../lib/models";

/**
 * Bed measurements (metres). Origin = floor, centre; the headboard is at -X (against
 * a wall), you lie along +X, the long sides face ±Z.
 */
export const BED = { length: 2.12, width: 1.83, mattressTop: 0.55, headboard: 0.8 } as const;

const FILE = "bed.glb";
const FIT = { width: BED.length };
const restyle = (m: THREE.MeshStandardMaterial) => {
  m.roughness = Math.max(m.roughness, 0.85); // linen and wood, not plastic
  m.metalness = 0;
};
preloadModel(FILE);

/** Queen bed (downloaded model): wooden frame and headboard, white linen and pillows. */
export function Bed() {
  // The model's headboard is at -Z: a quarter turn puts it at -X.
  return <Model file={FILE} rotationY={Math.PI / 2} fit={FIT} restyle={restyle} />;
}

/**
 * Duvet shape (metres, bed space): the mattress top it lies on, measured from the
 * bed model — the sheet's top is at 0.55 m, ~0.78 m either side of the middle,
 * running from just under the pillows (x = -0.96) to the foot (x = 0.98).
 */
export const DUVET = {
  top: 0.6,
  halfWidth: 0.765,
  foot: 0.98,
  /** Fabric length from the foot towards the pillows (plus a short drop over the foot). */
  length: 1.86,
  footDrop: 0.14,
  /** How far it hangs down the sides. */
  sideDrop: 0.3,
  /** Rounded edge over the mattress side — wide enough to clear the bed frame's side rails. */
  edgeRadius: 0.17,
  /** The same over the foot end, clearing the footboard. */
  footRadius: 0.13,
  /** Thickness of the fold (the doubled-over top edge). */
  fold: 0.075,
} as const;
/** Cloth grid: particles along the bed and across it are these + 1. */
export const SEGMENTS = { along: 42, across: 38 };

/** Soft quilted cotton: stitched squares on a muted slate blue, with a fine weave. */
export function paintQuilt(ctx: CanvasRenderingContext2D) {
  const n = 512;
  ctx.fillStyle = "#4a5874";
  ctx.fillRect(0, 0, n, n);
  // Fine weave noise.
  const image = ctx.getImageData(0, 0, n, n);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = (Math.random() - 0.5) * 14;
    image.data[i] += v;
    image.data[i + 1] += v;
    image.data[i + 2] += v;
  }
  ctx.putImageData(image, 0, 0);
  // Each quilted square: lighter in the puffy middle, darker at the stitches.
  const cell = n / 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const g = ctx.createRadialGradient(x * cell + cell / 2, y * cell + cell / 2, 4, x * cell + cell / 2, y * cell + cell / 2, cell * 0.72);
      g.addColorStop(0, "rgba(255,255,255,0.10)");
      g.addColorStop(1, "rgba(0,0,0,0.16)");
      ctx.fillStyle = g;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = "rgba(225,230,240,0.35)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  for (let k = 0; k <= 4; k++) {
    ctx.beginPath();
    ctx.moveTo(k * cell, 0);
    ctx.lineTo(k * cell, n);
    ctx.moveTo(0, k * cell);
    ctx.lineTo(n, k * cell);
    ctx.stroke();
  }
}

/** Rounded edge then a straight drop: distance `e` past the edge → [outwards, down]. */
function overEdge(e: number, r: number): [number, number] {
  if (e <= 0) return [e, 0];
  const arc = (Math.PI / 2) * r;
  if (e < arc) {
    const a = e / r;
    return [r * Math.sin(a), r * (1 - Math.cos(a))];
  }
  return [r, r + (e - arc)];
}

/**
 * Lays the duvet's vertices out for `progress`: draped over the mattress with
 * rounded edges hanging down the sides and foot, quilted puffs, soft wrinkles,
 * and the top edge folded back over itself — just under the pillows while you
 * sleep (with your shape under it), thrown back to the foot half once you're up.
 */
export function layDuvet(target: Float32Array, progress: number, hump = 0.15, cover?: number) {
  const p = Math.min(1, Math.max(0, progress));
  const ease = p * p * (3 - 2 * p);
  const { top, halfWidth: w, foot, length, footDrop, sideDrop, edgeRadius: r, fold } = DUVET;
  // How far up the bed it reaches before folding back (`cover` overrides: a made bed reaches the pillows).
  const covered = cover ?? 1.28 + (0.95 - 1.28) * ease;
  const lift = Math.sin(p * Math.PI) * 0.14; // the fold lifts while it's being thrown back
  const R = fold / 2;
  const sleeping = 1 - ease;
  const halfAcross = w + (Math.PI / 2) * r + sideDrop;

  for (let i = 0; i <= SEGMENTS.along; i++) {
    // t: distance along the fabric from the foot edge (negative = the drop over the foot).
    const t = -footDrop + (i / SEGMENTS.along) * (length + footDrop);
    let along = t;
    let layer = 0; // 0 = lying flat, 1 = the folded-back part on top
    let rise = 0;
    if (t > covered) {
      const k = t - covered;
      if (k < Math.PI * R) {
        const a = k / R;
        along = covered + R * Math.sin(a) + Math.sin(a) * lift * 0.3;
        rise = R * (1 - Math.cos(a)) + lift * Math.sin(a * 0.5);
        layer = a / Math.PI;
      } else {
        along = covered - (k - Math.PI * R);
        rise = fold + lift * Math.max(0, 1 - (k - Math.PI * R) / 0.5);
        layer = 1;
      }
    }
    for (let j = 0; j <= SEGMENTS.across; j++) {
      const s = -halfAcross + (j / SEGMENTS.across) * 2 * halfAcross;
      const edge = Math.abs(s) - w;
      // The folded part sits a little wider so it never fights the layer under it.
      const radius = r + layer * fold * 0.6;
      const [out, down] = overEdge(edge, radius);
      let z = Math.sign(s) * (Math.min(Math.abs(s), w) + Math.max(0, out));
      let y = top + rise - down;
      // Over the foot (bottom layer only).
      let x = foot - along;
      if (along < 0) {
        const [fOut, fDown] = overEdge(-along, DUVET.footRadius);
        x = foot + fOut;
        y -= fDown;
      }
      // Quilted puffs on the flat top, your shape under it while asleep, gentle wrinkles.
      const flat = edge < 0 ? 1 : Math.max(0, 1 - edge / (r * 2));
      const puff = Math.max(0, Math.sin(Math.PI * ((t / 0.31) % 1)) * Math.sin(Math.PI * (((s + 2) / 0.38) % 1)));
      y += puff * 0.014 * flat;
      if (layer === 0 && along > 0.15) {
        const body = Math.exp(-((s / 0.3) ** 2)) * Math.min(1, (along - 0.15) / 0.35) * Math.min(1, Math.max(0, (covered - along) / 0.25 + 0.6));
        y += body * hump * sleeping * flat;
      }
      const sway = Math.sin(t * 9.0 + s * 3.0) * 0.5 + Math.sin(t * 23.0 - s * 7.0) * 0.25;
      y += sway * 0.006 * flat;
      if (edge > 0) z += Math.sign(s) * Math.sin(t * 11.0 + j) * 0.006 * Math.min(1, edge / 0.15);
      const v = (i * (SEGMENTS.across + 1) + j) * 3;
      target[v] = x;
      target[v + 1] = y;
      target[v + 2] = z;
    }
  }
}

