import * as THREE from "three";
import { createRandom } from "@/shared/lib";
import { BENDS, foldPoint, PRAYER_MAT } from "./fold";
import { MAT_UV } from "./matTexture";

const { width, length, thickness, fringe } = PRAYER_MAT;
const TASSELS = 64;
const BEND_STEPS = 6;

/** Grid lines from -half to half: a few on the flat parts, close together where it bends. */
function lines(half: number, bends: readonly { at: number; half: number }[]) {
  const at = new Set<number>([-half, half]);
  for (const b of bends) for (let i = 0; i <= BEND_STEPS; i++) at.add(b.at + (i / BEND_STEPS - 0.5) * 2 * b.half);
  return [...at].sort((a, b) => a - b);
}

export interface MatGeometry {
  geometry: THREE.BufferGeometry;
  /** Move the vertices to how far it is open (0 = folded, 1 = flat). */
  setOpen: (open: number) => void;
  dispose: () => void;
}

/** The whole mat (both faces, edges and fringe) as one mesh whose vertices fold. */
export function createMatGeometry(): MatGeometry {
  const flat: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const vertex = (x: number, y: number, z: number, u: number, v: number) => {
    flat.push(x, y, z);
    uv.push(u, v);
    return flat.length / 3 - 1;
  };
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, a, c, d);

  const xs = lines(width / 2, BENDS.x);
  const zs = lines(length / 2, BENDS.z);

  // Faces: the pattern on top, its paler reverse underneath.
  for (const top of [true, false]) {
    const area = top ? MAT_UV.front : MAT_UV.back;
    const start = flat.length / 3;
    for (const z of zs) {
      for (const x of xs) {
        const across = x / width + 0.5;
        const down = z / length + 0.5;
        vertex(x, top ? thickness : 0, z, area.u0 + (area.u1 - area.u0) * across, area.v0 + (area.v1 - area.v0) * down);
      }
    }
    const n = xs.length;
    for (let j = 0; j < zs.length - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const a = start + j * n + i;
        if (top) quad(a, a + n, a + n + 1, a + 1);
        else quad(a, a + 1, a + n + 1, a + n);
      }
    }
  }

  // Bound edges all the way round.
  const { u: eu, v: ev } = MAT_UV.edge;
  const edge = (points: [number, number][]) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [[x0, z0], [x1, z1]] = [points[i], points[i + 1]];
      quad(vertex(x0, 0, z0, eu, ev), vertex(x1, 0, z1, eu, ev), vertex(x1, thickness, z1, eu, ev), vertex(x0, thickness, z0, eu, ev));
    }
  };
  const [w, l] = [width / 2, length / 2];
  edge(xs.map((x) => [x, l]));
  edge([...zs].reverse().map((z) => [w, z]));
  edge([...xs].reverse().map((x) => [x, -l]));
  edge(zs.map((z) => [-w, z]));

  // Fringe at both ends: thin tassels, seen from above and below.
  const random = createRandom(11);
  const { u: fu, v: fv } = MAT_UV.fringe;
  const pitch = width / TASSELS;
  for (const end of [-1, 1]) {
    for (let i = 0; i < TASSELS; i++) {
      const x = -w + (i + 0.5) * pitch;
      const lean = (random() - 0.5) * pitch * 0.9;
      const reach = fringe * (0.85 + random() * 0.15);
      const corners = [
        [x - pitch * 0.4, end * l],
        [x + pitch * 0.4, end * l],
        [x + pitch * 0.22 + lean, end * (l + reach)],
        [x - pitch * 0.22 + lean, end * (l + reach)],
      ];
      for (const up of [true, false]) {
        const [a, b, c, d] = corners.map(([cx, cz]) => vertex(cx, up ? thickness * 0.7 : thickness * 0.3, cz, fu, fv));
        if (up === end > 0) quad(a, d, c, b);
        else quad(a, b, c, d);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(flat.slice(), 3);
  geometry.setAttribute("position", position);
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);

  let current = -1;
  const setOpen = (open: number) => {
    if (open === current) return;
    current = open;
    for (let i = 0; i < position.count; i++) position.setXYZ(i, ...foldPoint(flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2], open));
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
  };
  setOpen(0);
  return { geometry, setOpen, dispose: () => geometry.dispose() };
}
