import * as THREE from "three";

/**
 * The notebook's own space (metres): the spine is the Y axis, x runs right across the open
 * right-hand page, y up the page, and z out of the page towards the reader. Closed, it
 * covers x = 0 … width with its front cover on +z.
 */
export const NOTEBOOK = {
  width: 0.15,
  length: 0.21,
  /** The page block, shared between the two halves as pages are turned. */
  pages: 0.01,
  cover: 0.002,
  page: { width: 0.146, length: 0.204 },
} as const;

/** Open, both halves rise a little from the spine, like a book held in two hands (radians). */
export const RISE = 0.13;
/** Strips across a turning page. */
export const STRIPS = 16;
/** How far the spine side trails the outer edge while a page turns. */
const LAG = 0.4;

const { clamp, lerp } = THREE.MathUtils;
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Direction (radians, 0 = flat to the right, π = flat to the left) of a turning page at `s`
 * (0 = spine, 1 = outer edge) when it is `t` of the way over. The edge goes first and the
 * rest follows. It never leaves the range between the two halves, so it can't cut into them.
 */
export function leafAngle(s: number, t: number) {
  const p = smooth(clamp(t * (1 + LAG) - LAG * (1 - s), 0, 1));
  return lerp(RISE, Math.PI - RISE, p);
}

/** The curve of a turning page from the spine out: STRIPS + 1 points `[x, z, direction]`. */
export function leafCurve(t: number, done: number): [number, number, number][] {
  const left = NOTEBOOK.pages * done;
  const right = NOTEBOOK.pages - left;
  const p = smooth(clamp(t, 0, 1));
  // From the top of the right-hand block to the top of the left-hand one.
  let x = lerp(-right, left, p) * Math.sin(RISE);
  let z = lerp(right, left, p) * Math.cos(RISE) + 0.0006;
  const step = NOTEBOOK.page.width / STRIPS;
  const curve: [number, number, number][] = [[x, z, leafAngle(0, t)]];
  for (let i = 1; i <= STRIPS; i++) {
    const a = leafAngle((i - 0.5) / STRIPS, t);
    x += Math.cos(a) * step;
    z += Math.sin(a) * step;
    curve.push([x, z, leafAngle(i / STRIPS, t)]);
  }
  return curve;
}

/** One side of a turning page. `back` is what you read once it has landed on the left. */
export function createLeafGeometry(back: boolean) {
  const g = new THREE.BufferGeometry();
  const n = (STRIPS + 1) * 2;
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const uv = new Float32Array(n * 2);
  const index: number[] = [];
  for (let i = 0; i <= STRIPS; i++) {
    const u = back ? 1 - i / STRIPS : i / STRIPS;
    uv.set([u, 0, u, 1], i * 4);
    if (i === STRIPS) continue;
    const [a, b, c, d] = [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 3];
    index.push(...(back ? [a, b, c, c, b, d] : [a, c, b, c, d, b]));
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  shapeLeaf(g, leafCurve(0, 0), back);
  return g;
}

/** Bends a page along `curve`. */
export function shapeLeaf(g: THREE.BufferGeometry, curve: [number, number, number][], back: boolean) {
  const { position, normal } = g.attributes as Record<string, THREE.BufferAttribute>;
  const side = back ? -1 : 1;
  const half = NOTEBOOK.page.length / 2;
  curve.forEach(([x, z, a], i) => {
    const [nx, nz] = [-Math.sin(a) * side, Math.cos(a) * side];
    for (const [k, y] of [[i * 2, -half], [i * 2 + 1, half]] as const) {
      position.setXYZ(k, x + nx * 0.0001, y, z + nz * 0.0001);
      normal.setXYZ(k, nx, 0, nz);
    }
  });
  position.needsUpdate = true;
  normal.needsUpdate = true;
}
