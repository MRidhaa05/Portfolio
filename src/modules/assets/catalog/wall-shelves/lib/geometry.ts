import * as THREE from "three";
import { createParts } from "../../../lib/parts";

/** Metres. `height` is the top of the board, from the floor. */
export const WALL_SHELVES = { width: 1.12, depth: 0.36, board: 0.036, height: 1.24 } as const;

const { width, depth, board, height } = WALL_SHELVES;
const BRACKET = { x: width / 2 - 0.17, width: 0.026, steel: 0.008, drop: 0.17, arm: depth - 0.07 } as const;

export function createBoard() {
  const parts = createParts(31);
  parts.board([width, board, depth - 0.002], [0, height - board / 2, depth / 2 + 0.001], 0.006);
  return parts.merge();
}

/** Two steel brackets under the board: a plate on the wall, an arm and a brace between them. */
export function createBrackets() {
  const parts = createParts();
  const under = height - board;
  const { steel, drop, arm } = BRACKET;
  const reach = { z: arm * 0.72, y: drop * 0.8 };
  for (const x of [-BRACKET.x, BRACKET.x]) {
    parts.box([BRACKET.width, drop, steel], [x, under - drop / 2, steel / 2 + 0.001]);
    parts.box([BRACKET.width, steel, arm], [x, under - steel / 2, arm / 2 + 0.001]);
    const brace = new THREE.BoxGeometry(0.012, steel, Math.hypot(reach.z, reach.y) - 0.006).rotateX(-Math.atan2(reach.y, reach.z));
    parts.add(brace, [x, under - reach.y / 2 - steel / 2, reach.z / 2 + steel / 2]);
  }
  return parts.merge();
}
