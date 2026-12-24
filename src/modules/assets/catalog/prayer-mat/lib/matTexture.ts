const FACE = 2 / 3;

/** Where each part of the mat is in a design's picture (v = 1 is the top). */
export const MAT_UV = {
  front: { u0: 0, u1: FACE, v0: 1, v1: 0 },
  // A hair inside, so its edge never picks up the wool next to it.
  back: { u0: FACE + 0.002, u1: 0.999, v0: 0.999, v1: 0.502 },
  edge: { u: 0.75, v: 0.25 },
  fringe: { u: 0.92, v: 0.25 },
} as const;
