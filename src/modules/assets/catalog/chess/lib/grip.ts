/**
 * Where to hold a piece, worked out from its real shape: the model is cut into thin
 * horizontal slices, and the fingers go where it is narrow, with nothing much wider just
 * above (they come down from the top, so they have to fit past it).
 */
export interface Slice {
  y: number;
  /** Outline points [x, z]. */
  points: [number, number][];
  radius: number;
}

export interface Grip {
  /** Height above the piece's base, and how far off its axis (a horse's head leans forward). */
  y: number;
  x: number;
  z: number;
  /** Set when it's flat there: the direction it is thin in. */
  thin?: [number, number];
  /** Half its thickness along a horizontal direction, at the grip and at its widest above it. */
  half: (x: number, z: number) => number;
  widest: (x: number, z: number) => number;
}

/** Cuts triangles (x, y, z for each corner, metres) into slices `step` apart. */
export function sliceUp(triangles: ArrayLike<number>, height: number, step = 0.0015): Slice[] {
  const slices: Slice[] = Array.from({ length: Math.floor(height / step) }, (_, i) => ({ y: (i + 0.5) * step, points: [], radius: 0 }));
  for (let t = 0; t + 8 < triangles.length; t += 9) {
    const ys = [triangles[t + 1], triangles[t + 4], triangles[t + 7]];
    const first = Math.max(0, Math.ceil(Math.min(...ys) / step - 0.5));
    const last = Math.min(slices.length - 1, Math.floor(Math.max(...ys) / step - 0.5));
    for (let i = first; i <= last; i++) {
      const { y, points } = slices[i];
      for (let e = 0; e < 3; e++) {
        const a = t + e * 3;
        const b = t + ((e + 1) % 3) * 3;
        const [ya, yb] = [triangles[a + 1], triangles[b + 1]];
        if (ya < y === yb < y) continue;
        const k = (y - ya) / (yb - ya);
        points.push([triangles[a] + (triangles[b] - triangles[a]) * k, triangles[a + 2] + (triangles[b + 2] - triangles[a + 2]) * k]);
      }
    }
  }
  for (const s of slices) s.radius = s.points.reduce((r, [x, z]) => Math.max(r, Math.hypot(x, z)), 0);
  return slices.filter((s) => s.points.length > 2);
}

const extent = (points: [number, number][], x: number, z: number, cx: number, cz: number) =>
  points.reduce((most, [px, pz]) => Math.max(most, Math.abs((px - cx) * x + (pz - cz) * z)), 0);

const box = (points: [number, number][]) => {
  const xs = points.map((p) => p[0]);
  const zs = points.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, wide: (x1 - x0) / 2, deep: (z1 - z0) / 2 };
};

/** The fingertips touch this far below and above the point they meet at. */
const TIP = { below: 0.0062, above: 0.004 };
const touching = (s: Slice, y: number) => s.y > y - TIP.below && s.y < y + TIP.above;
/** How much wider than the grip the piece may get just above it (the fingers arch over that). */
const FLARE = 0.0022;

/** Held lower than this, the wrist would brush the tall pieces behind (so pawns are taken by the head). */
const HIGH = 0.037;

/** This many times longer than wide counts as flat: held by its sides only. */
const THIN = 1.5;
/** What it costs to hold something by its flat sides. */
const FLAT = 0.012;

export function findGrip(slices: Slice[], height: number): Grip {
  let best: { slice: Slice; cost: number } | null = null;
  for (const slice of slices) {
    if (slice.y < Math.max(0.02, height * 0.45) || slice.y > height - 0.006) continue;
    const b = box(slice.points);
    const thickness = (s: Slice) => {
      const c = box(s.points);
      return b.deep > b.wide * THIN ? c.wide : b.wide > b.deep * THIN ? c.deep : s.radius;
    };
    const here = thickness(slice);
    // Across the whole fingertip it should be about as thick as at its middle…
    const near = slices.filter((s) => touching(s, slice.y)).map(thickness);
    // …and above it no wider than the fingers can arch over.
    const above = Math.max(here, ...slices.filter((s) => s.y > slice.y && s.y < slice.y + 0.03).map(thickness));
    // Something flat can only be taken from two sides, which twists the wrist on far squares.
    const flat = Math.max(b.deep, b.wide) > Math.min(b.deep, b.wide) * THIN ? FLAT : 0;
    const cost = flat + here + Math.max(0, Math.max(...near) - here) * 1.5 + Math.max(0, above - here - FLARE) * 8 + Math.max(0, height * 0.62 - slice.y) * 0.12 + Math.max(0, HIGH - slice.y) * 0.4;
    if (!best || cost < best.cost) best = { slice, cost };
  }
  const slice = best?.slice ?? slices[Math.floor(slices.length * 0.7)];
  const { x, z, wide, deep } = box(slice.points);
  // They touch the widest part within their own height.
  const touched = slices.filter((s) => touching(s, slice.y)).flatMap((s) => s.points);
  const higher = slices.filter((s) => s.y >= slice.y && s.y < slice.y + 0.03).flatMap((s) => s.points);
  return {
    y: slice.y,
    x: Math.abs(x) < 0.001 ? 0 : x,
    z: Math.abs(z) < 0.001 ? 0 : z,
    thin: deep > wide * THIN ? [1, 0] : wide > deep * THIN ? [0, 1] : undefined,
    half: (dx, dz) => extent(touched, dx, dz, x, z),
    widest: (dx, dz) => extent(higher, dx, dz, x, z),
  };
}
