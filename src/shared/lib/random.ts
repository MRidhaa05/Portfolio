/**
 * Small seeded PRNG (mulberry32). Procedural textures use it so they look the
 * same on every load instead of changing each refresh.
 */
export function createRandom(seed: number) {
  let t = seed >>> 0;
  return function random() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
