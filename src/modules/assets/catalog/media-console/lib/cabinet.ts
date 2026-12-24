import * as THREE from "three";
import { createCanvasTexture } from "@/shared/three";
import { createRandom } from "@/shared/lib";
import { createParts } from "../../../lib/parts";
import { BAY, CONSOLE } from "./dimensions";

const { width: W, height: H, depth: D, legs: LEGS, board: B } = CONSOLE;
const FRONT = D / 2;
const FLOOR = LEGS + B; // inside of the console's bottom board
const CEILING = H - B;
/** How far the doors and dividers sit behind the front edge. */
const INSET = 0.012;

/** Every wooden part: the case, dividers, slatted sliding doors and tapered legs. */
export function createCabinetWood() {
  const wood = createParts(9);
  const mid = (H + LEGS) / 2;
  wood.board([W, B, D], [0, H - B / 2, 0], 0.005);
  wood.board([W, B, D], [0, LEGS + B / 2, 0], 0.005);
  for (const s of [-1, 1]) {
    wood.board([B, H - LEGS - B * 2 + 0.002, D], [s * (W / 2 - B / 2), mid, 0], 0.004);
    wood.board([0.018, H - LEGS - B * 2 + 0.002, D - 0.03], [s * (BAY.width / 2 + 0.009), mid, -0.004]);
  }
  wood.board([W - B * 2, H - LEGS - B * 2, 0.008], [0, mid, BAY.back - 0.015]);

  // Doors: half-round slats side by side, with a flat stile at the end you pull.
  const doorHeight = CEILING - FLOOR - 0.006;
  const from = BAY.width / 2 + 0.018;
  const to = W / 2 - B;
  const stile = 0.03;
  const slats = 40;
  const pitch = (to - from - stile) / slats;
  for (const s of [-1, 1]) {
    wood.board([stile, doorHeight, 0.018], [s * (from + stile / 2), mid, FRONT - INSET - 0.009]);
    for (let i = 0; i < slats; i++) {
      const g = new THREE.CylinderGeometry(pitch * 0.505, pitch * 0.505, doorHeight, 6, 1, true, -Math.PI / 2, Math.PI);
      const shift = [wood.random(), wood.random()];
      const { uv } = g.attributes;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * 0.55 + shift[0], uv.getX(k) * 0.02 + shift[1]);
      wood.add(g, [s * (from + stile + pitch * (i + 0.5)), mid, FRONT - INSET - 0.008]);
    }
  }

  // Legs lean outwards and get thinner towards the floor.
  forEachLeg((x, z, tilt) => {
    const g = new THREE.CylinderGeometry(0.019, 0.0125, LEGS - 0.028, 20);
    wood.add(g.translate(0, (LEGS + 0.028) / 2 - LEGS, 0).applyMatrix4(tilt), [x, LEGS, z]);
  });
  // The rails they are fixed to.
  for (const s of [-1, 1]) wood.board([W - 0.3, 0.018, 0.04], [0, LEGS - 0.009, s * 0.13]);
  return wood.merge();
}

/** Calls back for each leg with where it meets the case and how it leans. */
function forEachLeg(each: (x: number, z: number, tilt: THREE.Matrix4) => void) {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      // Shear rather than turn, so the foot stays flat on the floor.
      const tilt = new THREE.Matrix4().set(1, -sx * 0.22, 0, 0, 0, 1, 0, 0, 0, -sz * 0.12, 1, 0, 0, 0, 0, 1);
      each(sx * (W / 2 - 0.17), sz * 0.13, tilt);
    }
  }
}

/** Brass: caps on the feet and a long pull on each door. */
export function createCabinetBrass() {
  const brass = createParts();
  forEachLeg((x, z, tilt) => {
    const g = new THREE.CylinderGeometry(0.0132, 0.0115, 0.03, 20).translate(0, 0.015 - LEGS, 0).applyMatrix4(tilt);
    brass.add(g, [x, LEGS, z]);
  });
  const mid = (FLOOR + CEILING) / 2;
  for (const s of [-1, 1]) brass.box([0.008, 0.15, 0.012], [s * (BAY.width / 2 + 0.033), mid, FRONT - INSET + 0.003], 0.003);
  return brass.merge();
}

const SPINES = 32;
const SPINE_COLOURS = ["#1f2a44", "#7d2b2b", "#d8cdb8", "#26262a", "#b5803a", "#3d5a4c", "#8c8f96", "#c65a35", "#44305c", "#e6e1d6", "#2f6272", "#5b4636"];

/** Record spines side by side, one column each: plain card with lines of tiny print. */
export function createSpineTexture() {
  const random = createRandom(77);
  const column = 32;
  return createCanvasTexture(SPINES * column, 512, (ctx) => {
    for (let i = 0; i < SPINES; i++) {
      const x = i * column;
      const colour = SPINE_COLOURS[Math.floor(random() * SPINE_COLOURS.length)];
      const light = parseInt(colour.slice(1, 3), 16) > 150;
      ctx.fillStyle = colour;
      ctx.fillRect(x, 0, column, 512);
      ctx.fillStyle = "rgba(0,0,0,0.22)"; // worn, darker edges
      ctx.fillRect(x, 0, 3, 512);
      ctx.fillRect(x + column - 3, 0, 3, 512);
      ctx.fillStyle = light ? "#2a2622" : "#efe8da";
      // Artist, title and number, as strokes too small to read.
      let y = 40 + random() * 30;
      for (const words of [2 + Math.floor(random() * 2), 2 + Math.floor(random() * 3)]) {
        for (let w = 0; w < words; w++) {
          const length = 22 + random() * 40;
          for (let d = 0; d < length; d += 5) ctx.fillRect(x + 11, y + d, 10 * (0.7 + random() * 0.3), 3);
          y += length + 9;
        }
        y += 26;
      }
      for (let d = 0; d < 24; d += 5) ctx.fillRect(x + 12, 462 + d, 8, 3);
    }
  });
}

/** A row of records in the open bay, the last few leaning on the others. */
export function createRecords() {
  const records = createParts(5);
  const size = 0.312;
  let x = -BAY.width / 2 + 0.012;
  const end = BAY.width / 2 - 0.105;
  const put = (thickness: number, lean: number) => {
    const g = new THREE.BoxGeometry(thickness * 0.93, size, size);
    const column = Math.floor(records.random() * SPINES);
    const { uv } = g.attributes;
    // Faces are +x, -x, +y, -y, +z, -z with four corners each: only the front is the spine.
    for (let k = 0; k < uv.count; k++) {
      const spine = k >= 16 && k < 20;
      uv.setXY(k, (column + (spine ? 0.06 + uv.getX(k) * 0.88 : 0.2)) / SPINES, spine ? uv.getY(k) : 0.02);
    }
    // Lean about the bottom right corner.
    g.translate(-thickness / 2, size / 2, 0).rotateZ(lean).translate(thickness, 0, 0);
    records.add(g, [x, FLOOR + 0.001, FRONT - 0.045 - size / 2 - records.random() * 0.008]);
  };
  while (x < end) {
    const thickness = 0.005 + records.random() * 0.006;
    put(thickness, 0);
    x += thickness;
  }
  for (let i = 0; i < 4; i++) {
    x += i === 0 ? 0.052 : 0.0095;
    put(0.0085, 0.155);
  }
  return records.merge();
}
