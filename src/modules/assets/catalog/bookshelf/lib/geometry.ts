import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createRandom } from "@/shared/lib";
import { SHELF } from "./dimensions";

type Triple = [number, number, number];

/** Metres of wood covered by one repeat of the grain texture. */
const GRAIN = 0.7;

/**
 * Lays the grain along the longest side of a board, the way timber is cut, starting at a
 * different spot on each board so no two look the same.
 */
function alongTheGrain(geometry: THREE.BufferGeometry, size: Triple, random: () => number) {
  const long = size.indexOf(Math.max(...size));
  const shift = [random(), random()];
  const { position, normal, uv } = geometry.attributes;
  const at = (i: number, axis: number) => position.getComponent(i, axis);
  for (let i = 0; i < position.count; i += 3) {
    // One flat direction per triangle, so the rounded edges don't smear.
    const n = [0, 1, 2].map((a) => Math.abs(normal.getComponent(i, a) + normal.getComponent(i + 1, a) + normal.getComponent(i + 2, a)));
    const facing = n.indexOf(Math.max(...n));
    const [a, b] = [0, 1, 2].filter((axis) => axis !== facing);
    const [along, across] = b === long ? [b, a] : [a, b];
    for (let k = i; k < i + 3; k++) uv.setXY(k, at(k, along) / GRAIN + shift[0], at(k, across) / GRAIN + shift[1]);
  }
}

/** Every wooden part of the bookcase as one mesh: carcass, planked back, mouldings and cupboard doors. */
export function createShelfWood() {
  const { width, height: H, depth: D, inner, board, levels, front, lip } = SHELF;
  const random = createRandom(7);
  const parts: THREE.BufferGeometry[] = [];
  const box = (size: Triple, at: Triple, radius = 0.003) => {
    const g = new RoundedBoxGeometry(...size, 1, Math.min(radius, Math.min(...size) / 2.2));
    alongTheGrain(g, size, random);
    parts.push(g.translate(...at));
  };

  const W = width - 0.05; // the case itself; the crown and the plinth stand out from it
  const post = (W - inner) / 2;
  const base = 0.08;
  const crown = 0.075;

  // Sides, the posts in front of them, and a back of vertical planks.
  for (const side of [-1, 1]) {
    box([0.026, H - crown - 0.01, front - 0.02], [side * (W / 2 - 0.013), (H - crown) / 2, (front - 0.02) / 2 + 0.002]);
    box([post, H - crown - base, 0.022], [side * (W / 2 - post / 2), (H - crown + base) / 2, front - 0.009], 0.004);
  }
  box([W - 0.05, H - crown - base, 0.004], [0, (H - crown + base) / 2, 0.003]);
  const planks = 7;
  const plank = (W - 0.05) / planks;
  for (let i = 0; i < planks; i++) box([plank - 0.0025, H - crown - base, 0.009], [(i - (planks - 1) / 2) * plank, (H - crown + base) / 2, 0.0095]);

  // Shelves, each with a deeper strip along the front (the name plates sit on it).
  for (const y of levels) {
    box([W - 0.05, board, front - 0.024], [0, y - board / 2, (front - 0.024) / 2 + 0.012]);
    box([inner, lip, 0.018], [0, y - lip / 2, front - 0.009], 0.004);
  }

  // Under the crown: a rail, then three steps of moulding.
  const top = H - crown;
  box([inner, 0.045, 0.018], [0, top - 0.0225, front - 0.009], 0.004);
  box([W + 0.012, 0.02, front + 0.012], [0, top + 0.01, (front + 0.012) / 2], 0.006);
  box([W + 0.03, 0.03, front + 0.018], [0, top + 0.035, (front + 0.018) / 2], 0.012);
  box([width, 0.025, D], [0, H - 0.0125, D / 2], 0.005);

  // Plinth.
  box([W + 0.02, base - 0.015, front + 0.01], [0, (base - 0.015) / 2, (front + 0.01) / 2]);
  box([W + 0.008, 0.015, front + 0.004], [0, base - 0.0075, (front + 0.004) / 2], 0.006);

  // Cupboard: two framed doors.
  const doorBottom = base + 0.006;
  const doorTop = levels[0] - lip - 0.006;
  const doorH = doorTop - doorBottom;
  const doorW = inner / 2 - 0.005;
  const rail = 0.05;
  const midY = (doorTop + doorBottom) / 2;
  for (const side of [-1, 1]) {
    const x = side * (inner / 4);
    for (const s of [-1, 1]) {
      box([rail, doorH, 0.02], [x + (s * (doorW - rail)) / 2, midY, front - 0.01]);
      box([doorW - rail * 2, rail, 0.02], [x, midY + (s * (doorH - rail)) / 2, front - 0.01]);
    }
    box([doorW - rail * 2 + 0.004, doorH - rail * 2 + 0.004, 0.008], [x, midY, front - 0.018]);
    box([doorW - rail * 2 - 0.05, doorH - rail * 2 - 0.05, 0.012], [x, midY, front - 0.013], 0.005); // raised panel
  }

  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Brass fittings: door knobs and hinges, and the pegs that hold up the shelves. */
export function createShelfBrass() {
  const { width, board, levels, front, inner, lip } = SHELF;
  const parts: THREE.BufferGeometry[] = [];
  const doorMid = (levels[0] - lip + 0.08) / 2;
  for (const side of [-1, 1]) {
    const x = side * 0.03;
    parts.push(new THREE.CylinderGeometry(0.0045, 0.0065, 0.014, 12).rotateX(Math.PI / 2).translate(x, doorMid + 0.05, front + 0.007));
    parts.push(new THREE.SphereGeometry(0.0105, 16, 10).scale(1, 1, 0.75).translate(x, doorMid + 0.05, front + 0.0175));
    for (const y of [doorMid - 0.12, doorMid + 0.12]) parts.push(new THREE.CylinderGeometry(0.004, 0.004, 0.036, 10).translate(side * (inner / 2 - 0.001), y, front + 0.001));
    for (const y of levels.slice(1)) for (const z of [0.07, 0.24]) parts.push(new THREE.CylinderGeometry(0.004, 0.004, 0.018, 8).rotateZ(Math.PI / 2).translate(side * (width / 2 - 0.058), y - board - 0.004, z));
  }
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}
