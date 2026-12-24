/**
 * The shape of a bare left foot, sculpted from simple rounded forms that melt into each
 * other (a signed distance field) and turned into a mesh. Your VRoid model only has a
 * sock-shaped stump inside its shoes, so this is what you see when he goes barefoot.
 *
 * Metres, in the model's own space but centred on the ankle: +X to the outer side, +Y up
 * from the sole, +Z towards the toes. The right foot is its mirror image.
 */
type P3 = readonly [number, number, number];

/** Rounded limb from `a` to `b`: radius `ra` at one end, `rb` at the other. */
interface Limb {
  a: P3;
  b: P3;
  ra: number;
  rb: number;
  /** Squash along X, Y, Z (1 = round; 0.8 = 20 % thinner). */
  squash?: P3;
}

/** The sole stays this far above the floor, so the ink outline around it shows. */
export const SOLE = 0.002;

/** Heel, arch, instep, ball and the shaft up into the trouser leg. */
const BODY: Limb[] = [
  { a: [0, 0.031, -0.05], b: [0.001, 0.036, -0.044], ra: 0.031, rb: 0.031 }, // heel
  { a: [0, 0.062, -0.046], b: [0, 0.12, -0.034], ra: 0.029, rb: 0.03, squash: [0.94, 1, 1.18] }, // back of the ankle
  { a: [0, 0.12, -0.034], b: [0, 0.2, -0.035], ra: 0.03, rb: 0.029, squash: [0.98, 1, 1.3] }, // shin
  { a: [-0.002, 0.082, -0.016], b: [-0.008, 0.032, 0.066], ra: 0.031, rb: 0.022 }, // instep
  { a: [0.013, 0.02, -0.034], b: [0.024, 0.017, 0.062], ra: 0.021, rb: 0.018 }, // outer edge
  { a: [-0.019, 0.02, 0.078], b: [0.024, 0.016, 0.066], ra: 0.021, rb: 0.017 }, // ball
];
/** The knobs on both sides of the ankle. */
const KNOBS: Limb[] = [
  { a: [-0.026, 0.095, -0.028], b: [-0.026, 0.095, -0.026], ra: 0.009, rb: 0.009 },
  { a: [0.026, 0.086, -0.034], b: [0.026, 0.086, -0.032], ra: 0.009, rb: 0.009 },
];

/** Big toe to little toe: knuckle, tip and thickness. */
export const TOES: Limb[] = [
  { a: [-0.026, 0.0175, 0.092], b: [-0.0265, 0.0125, 0.1405], ra: 0.0135, rb: 0.0122 },
  { a: [-0.0045, 0.0185, 0.092], b: [-0.0035, 0.0095, 0.1425], ra: 0.0098, rb: 0.0088 },
  { a: [0.0105, 0.0175, 0.088], b: [0.0135, 0.0088, 0.135], ra: 0.0092, rb: 0.0082 },
  { a: [0.0235, 0.016, 0.081], b: [0.0288, 0.0082, 0.1245], ra: 0.0087, rb: 0.0077 },
  { a: [0.0345, 0.014, 0.072], b: [0.0418, 0.0078, 0.111], ra: 0.0083, rb: 0.0073 },
];

function limb([x, y, z]: P3, { a, b, ra, rb, squash }: Limb) {
  const [sx, sy, sz] = squash ?? [1, 1, 1];
  const [px, py, pz] = [(x - a[0]) / sx, (y - a[1]) / sy, (z - a[2]) / sz];
  const [dx, dy, dz] = [(b[0] - a[0]) / sx, (b[1] - a[1]) / sy, (b[2] - a[2]) / sz];
  const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return (Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - ra - (rb - ra) * t) * Math.min(sx, sy, sz);
}

/** Joins two forms with a fillet of about `k`. */
function melt(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}

/** Distance to the surface of the foot (negative inside). */
export function footDistance(p: P3) {
  let foot = 1;
  for (const part of BODY) foot = melt(foot, limb(p, part), 0.026);
  for (const part of KNOBS) foot = melt(foot, limb(p, part), 0.012);
  // Toes hardly melt into each other, so there is a crease between them.
  let toes = 1;
  for (const toe of TOES) toes = melt(toes, limb(p, toe), 0.0024);
  const d = melt(foot, toes, 0.011);
  // Flat where it stands on the floor, with a soft rim.
  return -melt(-d, p[1] - SOLE, 0.006);
}

function normalAt([x, y, z]: P3): [number, number, number] {
  const e = 0.0006;
  const n = [footDistance([x + e, y, z]) - footDistance([x - e, y, z]), footDistance([x, y + e, z]) - footDistance([x, y - e, z]), footDistance([x, y, z + e]) - footDistance([x, y, z - e])];
  const length = Math.hypot(n[0], n[1], n[2]) || 1;
  return [n[0] / length, n[1] / length, n[2] / length];
}

/** Grid lines from `from` to `to`, `step(at)` apart. */
function lines(from: number, to: number, step: (at: number) => number) {
  const out = [from];
  while (out[out.length - 1] < to) out.push(out[out.length - 1] + step(out[out.length - 1]));
  return out;
}

export interface FootShape {
  positions: number[];
  normals: number[];
  /** Skin first, then the toenails. */
  index: number[];
  /** How many of `index` are skin. */
  skinCount: number;
  /** Vertices from here on are toenail. */
  nailsFrom: number;
}

/** The mesh of a left foot (naive surface nets: one vertex per grid cell the surface crosses). */
export function buildFoot(): FootShape {
  // Finer lines around the toes, where the detail is.
  const xs = lines(-0.052, 0.062, () => 0.0046);
  const ys = lines(-0.004, 0.18, (y) => (y < 0.03 ? 0.0042 : 0.013));
  const zs = lines(-0.112, 0.164, (z) => (z > 0.092 ? 0.0044 : 0.013));
  const [nx, ny, nz] = [xs.length, ys.length, zs.length];
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const field = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) field[at(i, j, k)] = footDistance([xs[i], ys[j], zs[k]]);

  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  const add = (p: P3, n: P3) => {
    positions.push(...p);
    normals.push(...n);
    return positions.length / 3 - 1;
  };

  const vertex = new Int32Array(field.length).fill(-1);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const sum = [0, 0, 0];
        let crossings = 0;
        for (let c = 0; c < 8; c++) {
          const from = [i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)];
          const f = field[at(from[0], from[1], from[2])];
          for (let axis = 0; axis < 3; axis++) {
            if (c & (1 << axis)) continue;
            const to = [...from];
            to[axis]++;
            const g = field[at(to[0], to[1], to[2])];
            if (f < 0 === g < 0) continue;
            const t = f / (f - g);
            [xs, ys, zs].forEach((grid, a) => (sum[a] += grid[from[a]] + (grid[to[a]] - grid[from[a]]) * t));
            crossings++;
          }
        }
        if (!crossings) continue;
        // Pull it exactly onto the surface.
        let p: P3 = [sum[0] / crossings, sum[1] / crossings, sum[2] / crossings];
        let n = normalAt(p);
        for (let step = 0; step < 2; step++) {
          const d = Math.max(-0.002, Math.min(0.002, footDistance(p)));
          p = [p[0] - n[0] * d, p[1] - n[1] * d, p[2] - n[2] * d];
          n = normalAt(p);
        }
        vertex[at(i, j, k)] = add(p, n);
      }

  // One square across every grid edge that goes from inside to outside.
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const inside = field[at(i, j, k)] < 0;
        const steps = [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ];
        steps.forEach(([x, y, z], axis) => {
          if (field[at(i + x, j + y, k + z)] < 0 === inside) return;
          const u = steps[(axis + 1) % 3];
          const v = steps[(axis + 2) % 3];
          const cell = (a: number, b: number) => vertex[at(i - a * u[0] - b * v[0], j - a * u[1] - b * v[1], k - a * u[2] - b * v[2])];
          const [a, b, c, d] = [cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)];
          index.push(...(inside ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
        });
      }

  const skinCount = index.length;
  const nailsFrom = positions.length / 3;
  for (const { b, rb } of TOES) addNail(b, rb, add, index);
  return { positions, normals, index, skinCount, nailsFrom };
}

/** A toenail: an oval laid over the top of the toe's tip. */
function addNail([x, , z]: P3, radius: number, add: (p: P3, n: P3) => number, index: number[]) {
  const RINGS = 3;
  const AROUND = 14;
  const on = (dx: number, dz: number) => {
    // Straight down onto the toe from above.
    let y = 0.04;
    for (let i = 0; i < 24; i++) y -= footDistance([x + dx, y, z + dz]);
    const n = normalAt([x + dx, y, z + dz]);
    return add([x + dx + n[0] * 0.0005, y + n[1] * 0.0005, z + dz + n[2] * 0.0005], n);
  };
  const forward = radius * 0.22;
  const centre = on(0, forward);
  let inner: number[] | null = null;
  for (let ring = 1; ring <= RINGS; ring++) {
    const outer = Array.from({ length: AROUND }, (_, i) => {
      const angle = (i / AROUND) * Math.PI * 2;
      // (a squarish oval, like a real nail)
      const round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.75;
      return on((ring / RINGS) * radius * 0.56 * round(Math.sin(angle)), forward + (ring / RINGS) * radius * 0.6 * round(Math.cos(angle)));
    });
    for (let i = 0; i < AROUND; i++) {
      const next = (i + 1) % AROUND;
      if (inner) index.push(inner[i], outer[i], outer[next], inner[i], outer[next], inner[next]);
      else index.push(centre, outer[i], outer[next]);
    }
    inner = outer;
  }
}
