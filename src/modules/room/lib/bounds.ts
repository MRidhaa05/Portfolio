import { useSyncExternalStore } from "react";
import * as THREE from "three";

/**
 * The real shapes of the placed items, measured from their actual meshes once their
 * models have loaded (sampled surfaces → boxes, see measureMeshes). Used for collisions (so you can't
 * walk through anything you can see) and for the layout check (no object inside another).
 */
const measured = new Map<string, THREE.Box3[]>();
const listeners = new Set<() => void>();
let version = 0;

/** Surface sampling step and floor-plan tile size (metres). */
const STEP = 0.05;
const TILE = 0.08;
/** Vertical gap that splits a tile's column into separate boxes (e.g. a desk top above its feet). */
const GAP = 0.06;

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const p = new THREE.Vector3();

/**
 * The real shape of everything visible under `root`, as a set of world-space boxes:
 * every triangle's surface is sampled every few centimetres, the samples are binned
 * into 8 cm floor tiles, each tile's column is split where it's empty (so the space
 * under a desk stays free), and neighbouring tiles with the same height range merge
 * into strips. Unlike one box per mesh, an L-shaped desk or a chair stays its shape.
 */
export function measureMeshes(root: THREE.Object3D): THREE.Box3[] {
  root.updateWorldMatrix(true, true);
  const tiles = new Map<string, number[]>(); // "ix,iz" → [x, y, z, x, y, z, …]
  const add = (v: THREE.Vector3) => {
    const key = `${Math.floor(v.x / TILE)},${Math.floor(v.z / TILE)}`;
    let list = tiles.get(key);
    if (!list) tiles.set(key, (list = []));
    list.push(v.x, v.y, v.z);
  };
  root.traverseVisible((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.noCollide) return;
    const pos = mesh.geometry.getAttribute("position");
    if (!pos) return;
    const index = mesh.geometry.getIndex();
    const count = index ? index.count : pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const ia = index ? index.getX(i) : i;
      const ib = index ? index.getX(i + 1) : i + 1;
      const ic = index ? index.getX(i + 2) : i + 2;
      a.fromBufferAttribute(pos, ia).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(pos, ib).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(pos, ic).applyMatrix4(mesh.matrixWorld);
      const longest = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
      const n = Math.min(80, Math.max(1, Math.ceil(longest / STEP)));
      for (let u = 0; u <= n; u++) {
        for (let v = 0; v <= n - u; v++) {
          const w = n - u - v;
          p.set(0, 0, 0).addScaledVector(a, u / n).addScaledVector(b, v / n).addScaledVector(c, w / n);
          add(p);
        }
      }
    }
  });

  // Each tile: split its samples into vertical runs, one box per run.
  type Run = { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number; ix: number; iz: number };
  const runs: Run[] = [];
  for (const [key, list] of tiles) {
    const [ix, iz] = key.split(",").map(Number);
    const order = Array.from({ length: list.length / 3 }, (_, k) => k).sort((m, n) => list[m * 3 + 1] - list[n * 3 + 1]);
    let run: Run | null = null;
    for (const k of order) {
      const x = list[k * 3];
      const y = list[k * 3 + 1];
      const z = list[k * 3 + 2];
      if (!run || y - run.maxY > GAP) {
        if (run) runs.push(run);
        run = { minX: x, maxX: x, minY: y, maxY: y, minZ: z, maxZ: z, ix, iz };
      } else {
        run.minX = Math.min(run.minX, x);
        run.maxX = Math.max(run.maxX, x);
        run.maxY = y;
        run.minZ = Math.min(run.minZ, z);
        run.maxZ = Math.max(run.maxZ, z);
      }
    }
    if (run) runs.push(run);
  }

  // Merge runs along x when they are neighbours with (nearly) the same height range. Tops
  // must match within 5 mm, or a raised spot (a monitor foot) would lift a whole strip
  // of desk top and make it look like it cuts into whatever stands further along.
  runs.sort((m, n) => m.iz - n.iz || Math.round(m.minY * 50) - Math.round(n.minY * 50) || m.ix - n.ix);
  const boxes: THREE.Box3[] = [];
  let strip: Run | null = null;
  for (const r of runs) {
    if (strip && r.iz === strip.iz && r.ix === strip.ix + 1 && Math.abs(r.minY - strip.minY) < 0.03 && Math.abs(r.maxY - strip.maxY) < 0.005) {
      strip.ix = r.ix;
      strip.maxX = Math.max(strip.maxX, r.maxX);
      strip.minZ = Math.min(strip.minZ, r.minZ);
      strip.maxZ = Math.max(strip.maxZ, r.maxZ);
      strip.minY = Math.min(strip.minY, r.minY);
      strip.maxY = Math.max(strip.maxY, r.maxY);
      continue;
    }
    if (strip) boxes.push(new THREE.Box3(new THREE.Vector3(strip.minX, strip.minY, strip.minZ), new THREE.Vector3(strip.maxX, strip.maxY, strip.maxZ)));
    strip = { ...r };
  }
  if (strip) boxes.push(new THREE.Box3(new THREE.Vector3(strip.minX, strip.minY, strip.minZ), new THREE.Vector3(strip.maxX, strip.maxY, strip.maxZ)));
  return boxes;
}

export function setMeasured(id: string, boxes: THREE.Box3[]) {
  measured.set(id, boxes);
  version++;
  listeners.forEach((listener) => listener());
}

export function getMeasured(id: string) {
  return measured.get(id);
}

/** Re-render when any item's measured shape changes. */
export function useMeasuredVersion() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version,
    () => 0,
  );
}
