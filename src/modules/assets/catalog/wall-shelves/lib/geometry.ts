import * as THREE from "three";
import { createParts } from "../../../lib/parts";

/** Metres. The heights are the tops of the boards, from the floor. */
export const WALL_SHELVES = { width: 0.96, depth: 0.36, board: 0.03, heights: [0.62, 1.02, 1.42] } as const;

const { width, depth, board, heights } = WALL_SHELVES;
const RAIL = { x: width / 2 - 0.14, width: 0.03, depth: 0.012, bottom: heights[0] - 0.16, top: heights[2] + 0.12 } as const;
/** Air between the wall and the back of a board: the rails run through it. */
const BACK = RAIL.depth + 0.002;

/** The boards, and a small box with a lid on the bottom one. */
export function createBoards() {
  const parts = createParts(31);
  for (const y of heights) parts.board([width, board, depth - BACK], [0, y - board / 2, BACK + (depth - BACK) / 2], 0.004);
  const at = { x: -0.2, z: 0.19 };
  parts.board([0.26, 0.085, 0.18], [at.x, heights[0] + 0.0425, at.z], 0.004);
  parts.board([0.268, 0.022, 0.188], [at.x, heights[0] + 0.098, at.z], 0.005);
  return parts.merge();
}

/** Two steel rails on the wall, with an arm under every board. */
export function createRails() {
  const parts = createParts();
  for (const x of [-RAIL.x, RAIL.x]) {
    parts.box([RAIL.width, RAIL.top - RAIL.bottom, RAIL.depth], [x, (RAIL.top + RAIL.bottom) / 2, RAIL.depth / 2 + 0.001]);
    for (const y of heights) {
      const under = y - board;
      parts.box([0.022, 0.014, depth - 0.05], [x, under - 0.007, BACK + (depth - 0.05) / 2]);
      parts.box([0.022, 0.05, 0.012], [x, under - 0.035, BACK + 0.006]);
    }
  }
  return parts.merge();
}

/** A vase on the top board and a bowl on the bottom one. */
export function createCeramics() {
  const parts = createParts();
  const pot = (profile: [number, number][], x: number, y: number) =>
    parts.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 28), [x, y, 0.19]);
  pot([[0, 0], [0.045, 0], [0.066, 0.03], [0.076, 0.075], [0.068, 0.12], [0.042, 0.16], [0.026, 0.19], [0.025, 0.215], [0.034, 0.23], [0.028, 0.23], [0.019, 0.21], [0.019, 0.17], [0, 0.17]], 0.24, heights[2]);
  pot([[0, 0], [0.04, 0], [0.045, 0.012], [0.08, 0.04], [0.098, 0.075], [0.093, 0.075], [0.074, 0.044], [0.04, 0.02], [0, 0.017]], 0.2, heights[0]);
  return parts.merge();
}
