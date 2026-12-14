"use client";

import type * as THREE from "three";
import { Model } from "../../../lib/Model";
import { preloadModel, tint } from "../../../lib/models";

/** Seat height (metres) — where you sit. */
export const SEAT_HEIGHT = 0.43;

const FILE = "chair.glb";
// The model's seat is at 33% of its height.
const FIT = { height: SEAT_HEIGHT / 0.33 };
const restyle = (m: THREE.MeshStandardMaterial) => {
  if (m.name === "Executive" || m.name === "Executive__2") tint(m, "#1b1b1f", 0.5, 0.05); // black leather
  else tint(m, "#2a2c31", 0.35, 0.7); // frame and base
};
preloadModel(FILE);

/**
 * High-back executive chair (downloaded model) in black leather.
 * Origin = floor under the seat centre; you sit facing +Z.
 */
export function OfficeChair() {
  return <Model file={FILE} fit={FIT} restyle={restyle} />;
}
