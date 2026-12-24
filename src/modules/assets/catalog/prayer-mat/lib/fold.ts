/**
 * The mat's shape at any moment between folded and open. Flat, it lies on the floor with
 * its head (the arches) towards -Z and its middle at the origin. It is folded like a real one:
 * in half across twice, then in half lengthways twice, always over the corner at the foot end on
 * the left, which stays where it is.
 */
/** The size of the rug it shows, so one person fits on it with room to spare. */
export const PRAYER_MAT = { width: 1.27, length: 1.73, thickness: 0.004, fringe: 0.05 } as const;

/** Air between two layers lying on each other (metres). */
const GAP = 0.0015;
const doubled = (height: number) => height * 2 + GAP;

const LAYERS_2 = doubled(PRAYER_MAT.thickness);
const LAYERS_4 = doubled(LAYERS_2);
const LAYERS_8 = doubled(LAYERS_4);
const LAYERS_16 = doubled(LAYERS_8);

/** Folded up: its size, and where its middle is compared to the middle of the open mat. */
export const FOLDED = {
  width: PRAYER_MAT.width / 4,
  length: PRAYER_MAT.length / 4,
  height: LAYERS_16,
  centre: [(-PRAYER_MAT.width * 3) / 8, 0, (PRAYER_MAT.length * 3) / 8] as [number, number, number],
} as const;

/** How far the bend of a fold in something `height` thick runs along the mat. */
const bendLength = (height: number) => (Math.PI * (height + GAP)) / 2;

/** The bends, for putting enough vertices there: across (x) and along (z), with half their length. */
export const BENDS = {
  x: [
    { at: 0, half: bendLength(PRAYER_MAT.thickness) / 2 },
    { at: -PRAYER_MAT.width / 4, half: bendLength(LAYERS_2) / 2 },
    // The same place on the half that is folded over.
    { at: PRAYER_MAT.width / 4, half: bendLength(LAYERS_2) / 2 },
  ],
  z: [
    { at: 0, half: bendLength(LAYERS_4) / 2 },
    { at: PRAYER_MAT.length / 4, half: bendLength(LAYERS_8) / 2 },
    { at: -PRAYER_MAT.length / 4, half: bendLength(LAYERS_8) / 2 },
  ],
} as const;

/**
 * Folds a slab lying along `s` over itself at s = 0 by `angle` (π = flat on top). Everything
 * at s < 0 stays put. Returns the new [s, y].
 */
function bend(s: number, y: number, height: number, angle: number): [number, number] {
  const length = bendLength(height);
  const along = s + length / 2;
  if (along <= 0 || angle < 1e-4) return [s, y];
  const radius = length / angle;
  const turned = Math.min(1, along / length) * angle;
  const beyond = Math.max(0, along - length);
  const r = radius + height / 2 - y; // the bend's centre is above the slab: its top ends up inside
  return [
    -length / 2 + r * Math.sin(turned) + beyond * Math.cos(turned),
    height / 2 + radius - r * Math.cos(turned) + beyond * Math.sin(turned),
  ];
}

const smooth = (t: number) => t * t * (3 - 2 * t);
/** Fold angle of the stage that opens while `open` goes from `from` to `to`. */
const angleOf = (open: number, from: number, to: number) => Math.PI * (1 - smooth(Math.min(1, Math.max(0, (open - from) / (to - from)))));

/** Where a point of the flat mat is when it is `open` (0 = folded, 1 = flat). One fold opens after the other. */
export function foldPoint(x: number, y: number, z: number, open: number): [number, number, number] {
  let point = bend(x, y, PRAYER_MAT.thickness, angleOf(open, 0.75, 1));
  const side = PRAYER_MAT.width / 4;
  point = bend(point[0] + side, point[1], LAYERS_2, angleOf(open, 0.5, 0.75));
  const fx = point[0] - side;
  // Lengthways the head end comes over, so `s` runs towards -Z.
  point = bend(-z, point[1], LAYERS_4, angleOf(open, 0.25, 0.5));
  const quarter = PRAYER_MAT.length / 4;
  point = bend(point[0] + quarter, point[1], LAYERS_8, angleOf(open, 0, 0.25));
  return [fx, point[1], -(point[0] - quarter)];
}
