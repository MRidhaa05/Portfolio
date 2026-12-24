/** The bookcase, in metres. Origin = floor under the middle of its back; shelves face +Z. */
export const SHELF = {
  /** Outside width, crown moulding included. */
  width: 0.96,
  height: 1.86,
  depth: 0.34,
  /** Width between the front posts: where books can stand. */
  inner: 0.82,
  board: 0.024,
  /** Height of the top face of each open shelf, bottom to top (a cupboard fills the space below). */
  levels: [0.5, 0.92, 1.34],
  /** Front edge of the shelf boards, and the height of the strip along it. */
  front: 0.318,
  lip: 0.034,
} as const;
