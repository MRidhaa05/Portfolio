import { createParts } from "../../../lib/parts";

/** Metres. The heights are the tops of the boards, from the floor. */
export const WALL_SHELVES = { width: 1.12, depth: 0.36, board: 0.03, heights: [1.24, 1.64] } as const;

const { width, depth, board, heights } = WALL_SHELVES;
const RAIL = { x: width / 2 - 0.16, width: 0.03, depth: 0.012, bottom: heights[0] - 0.16, top: heights[1] + 0.04 } as const;
/** Air between the wall and the back of a board: the rails run through it. */
const BACK = RAIL.depth + 0.002;

export function createBoards() {
  const parts = createParts(31);
  for (const y of heights) parts.board([width, board, depth - BACK], [0, y - board / 2, BACK + (depth - BACK) / 2], 0.004);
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
