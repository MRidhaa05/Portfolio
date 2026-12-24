/**
 * The mat's picture: a real rug, the Ottoman "Carpet with Triple-Arch Design" (about 1575-90),
 * photographed by its museum (see `prayerRug` in the credits). On the left its face, straightened,
 * with the niche towards the top; top right its paler reverse; below that plain wool.
 */
export const MAT_TEXTURE = "/textures/prayer-rug.webp";

const FACE = 2 / 3;

/** Where each part of the mat is in the picture (v = 1 is the top). */
export const MAT_UV = {
  front: { u0: 0, u1: FACE, v0: 1, v1: 0 },
  // A hair inside, so its edge never picks up the wool next to it.
  back: { u0: FACE + 0.002, u1: 0.999, v0: 0.999, v1: 0.502 },
  edge: { u: 0.75, v: 0.25 },
  fringe: { u: 0.92, v: 0.25 },
} as const;
