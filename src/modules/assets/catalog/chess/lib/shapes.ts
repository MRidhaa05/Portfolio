import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Kind } from "./rules";
import type { MadeShape } from "./looks";

/**
 * Piece shapes made in code: turned on a lathe like real ones (millimetres, from the base
 * up), plus the parts a lathe can't make. Facing +Z, base on y = 0.
 */
type Profile = [radius: number, height: number][];
const SEGMENTS = 32;

const base = (r: number): Profile => [[0, 0], [r, 0], [r, 2.2], [r - 0.6, 3.4], [r - 1.6, 4], [r - 1.4, 6], [r - 3.2, 8.4], [r - 5, 9.6], [r - 5, 10.8]];

/** Rounds a profile's corners off with a smooth curve through the points. */
function turned(profile: Profile, smooth = 0) {
  let points = profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.01), y));
  if (smooth) points = new THREE.SplineCurve(points).getPoints(profile.length * smooth).map((p) => p.setX(Math.max(p.x, 0.01)));
  return new THREE.LatheGeometry(points, SEGMENTS);
}
const ball = (r: number, y: number, squash = 1) => new THREE.SphereGeometry(r, 20, 14).scale(1, squash, 1).translate(0, y, 0);
const block = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

const rounded = (w: number, h: number, d: number, y: number) => new RoundedBoxGeometry(w, h, d, 2, 0.8).translate(0, y, 0);

function join(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const all = mergeGeometries(flat)!.scale(0.001, 0.001, 0.001);
  parts.forEach((p) => p.dispose());
  flat.forEach((p) => p.dispose());
  return all;
}

/** A horse's head cut from a board with rounded edges, standing on the piece's base. */
function horse(outline: [number, number][], thickness: number, y: number, round: number) {
  const shape = new THREE.Shape();
  const curve = new THREE.CatmullRomCurve3(outline.map(([x, h]) => new THREE.Vector3(x, h, 0)), true, "catmullrom", 0.35);
  curve.getPoints(outline.length * 5).forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)));
  const cut = new THREE.ExtrudeGeometry(shape, { depth: thickness - round * 2, bevelEnabled: true, bevelThickness: round, bevelSize: round * 0.8, bevelOffset: -round * 0.8, bevelSegments: 4, curveSegments: 1 })
    .translate(0, y, -(thickness - round * 2) / 2)
    .rotateY(-Math.PI / 2); // its nose towards +Z
  return toCreasedNormals(cut, 0.75);
}

const crenels = (r: number, y: number, h: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const from = (i / 6) * Math.PI * 2;
    const wedge = new THREE.Shape();
    wedge.absarc(0, 0, r, from, from + 0.68, false);
    wedge.absarc(0, 0, r - 4, from + 0.68, from, true);
    return new THREE.ExtrudeGeometry(wedge, { depth: h, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, y, 0);
  });

const CLUB: Record<Kind, () => THREE.BufferGeometry[]> = {
  p: () => [turned([...base(14), [7, 14], [5, 20], [4.4, 26], [4.6, 28.5]]), turned([[4.4, 28], [7.6, 29.4], [7.8, 30.6], [4.6, 32]]), ball(7.6, 38.4)],
  r: () => [turned([...base(16.5), [10.4, 14], [9, 24], [8.6, 36], [9.4, 40]]), turned([[8.6, 39], [12.2, 41], [12.6, 43], [12.6, 50], [8.2, 50], [8.2, 48], [0, 48]]), ...crenels(12.6, 50, 5)],
  n: () => [
    turned([...base(16), [11.4, 13], [10.4, 15], [0, 15.4]]),
    horse([[-8.4, 0], [-9, 9], [-7.6, 20], [-4.4, 30], [-1.2, 36.5], [-0.6, 42], [2.4, 38.4], [6.4, 34], [11.4, 27], [15, 20.6], [14.8, 16.6], [11.6, 15], [7.4, 18.4], [3.6, 18.6], [5.2, 12], [8.4, 5.6], [8.8, 0]], 14.5, 14.6, 3),
  ],
  b: () => [
    turned([...base(15), [8, 15], [5.6, 24], [4.9, 36], [5.2, 41]]),
    turned([[5, 40], [9.2, 41.8], [9.4, 43.2], [6, 45], [5.6, 46.4]]),
    turned([[5.2, 46], [8.2, 50], [8.8, 54], [7.6, 60], [4.6, 65.4], [1.8, 68]], 3),
    ball(2.7, 69.8),
  ],
  q: () => [
    turned([...base(17.5), [9.4, 16], [6.6, 28], [5.7, 44], [6.1, 51]]),
    turned([[6, 50], [10.6, 52], [10.8, 53.6], [7, 55.6], [6.4, 57.4]]),
    turned([[6.4, 57], [7.8, 64], [10.4, 72], [11.6, 75], [9.4, 75.6], [6, 77.4], [0, 79]]),
    ...Array.from({ length: 9 }, (_, i) => new THREE.SphereGeometry(1.7, 8, 6).translate(Math.cos((i / 9) * Math.PI * 2) * 10.4, 76, Math.sin((i / 9) * Math.PI * 2) * 10.4)),
    ball(3.2, 81.4),
  ],
  k: () => [
    turned([...base(18), [10, 17], [7.2, 30], [6.2, 48], [6.6, 56]]),
    turned([[6.4, 55], [11.2, 57], [11.4, 58.8], [7.4, 61], [6.8, 63]]),
    turned([[6.8, 62.6], [8.2, 70], [10.6, 78.6], [10.8, 80.4], [8, 82.6], [3, 85.4], [0, 85.8]]),
    block(2.8, 11, 2.8, 0, 90.5, 0),
    block(9, 2.8, 2.8, 0, 91.4, 0),
  ],
};

/** A rounded disc to stand on, with a groove above it. */
const foot = (r: number): Profile => [[0, 0], [r - 0.9, 0], [r - 0.2, 0.5], [r, 1.2], [r, 4], [r - 0.4, 4.9], [r - 1.4, 5.4], [r - 2.2, 5.4], [r - 2.2, 6.6], [r - 1.6, 7]];
/** A waisted stem from the foot up. */
const stem = (r: number, waist: number, top: number, height: number): Profile => [[r - 1.8, 7], [r - 4.2, 9.6], [waist + 1.6, height * 0.46], [waist, height * 0.74], [top, height]];
const MODERN: Record<Kind, () => THREE.BufferGeometry[]> = {
  p: () => [turned(foot(13.4)), turned(stem(13.4, 4.4, 5, 27), 6), ball(8, 33.4)],
  r: () => [
    turned(foot(16)),
    turned(stem(16, 8.2, 9.4, 37), 6),
    turned([[9.2, 36.6], [11.4, 37.4], [12.2, 38.6], [12.2, 46], [8, 46], [8, 44.4], [0, 44.4]]),
    // Four broad battlements.
    ...Array.from({ length: 4 }, (_, i) => {
      const from = (i / 4) * Math.PI * 2 + 0.28;
      const wedge = new THREE.Shape();
      wedge.absarc(0, 0, 11.9, from, from + 1.02, false);
      wedge.absarc(0, 0, 8.1, from + 1.02, from, true);
      return new THREE.ExtrudeGeometry(wedge, { depth: 4.6, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.3, bevelSegments: 2, curveSegments: 10 }).rotateX(-Math.PI / 2).translate(0, 45.9, 0);
    }),
  ],
  n: () => [
    turned([...foot(16), [12.4, 8.6], [10.6, 10.6], [10, 12.6], [0, 13]]),
    // A plain, smooth horse: arched neck, one ear, long face.
    horse([[-8.6, 0], [-10.2, 9], [-10, 19], [-7.4, 28.6], [-3, 35.4], [0.6, 38.2], [2.2, 43.4], [5.4, 37.4], [9.4, 32.8], [14.4, 25.4], [16, 21], [14.6, 17.8], [11, 17.4], [7, 20], [3.6, 20.4], [4, 15.6], [7, 9], [8.6, 0]], 14, 12.4, 4.2),
  ],
  b: () => [turned(foot(15)), turned(stem(15, 4.8, 5.4, 39), 6), turned([[5.2, 38.6], [8, 43], [9.2, 48.6], [8, 55], [4.8, 61.4], [2.4, 65.4], [0, 66.6]], 6)],
  q: () => [turned(foot(17)), turned(stem(17, 5.6, 6.2, 55), 6), turned([[6, 54.6], [7.4, 61], [10.4, 69], [12, 73.6], [11.4, 74.4], [9.8, 74], [5, 71.6], [0, 71]], 5), ball(4.8, 76)],
  k: () => [turned(foot(17.6)), turned(stem(17.6, 6, 6.6, 60), 6), turned([[6.4, 59.6], [7.6, 66], [10, 75], [11, 79.6], [10.2, 80.8], [6, 82.4], [0, 83]], 5), rounded(3.4, 13, 3.4, 88), rounded(10.6, 3.4, 3.4, 89.2)],
};

/** One merged geometry for a piece, in metres. */
export const shapeGeometry = (shape: MadeShape, kind: Kind) => join((shape === "club" ? CLUB : MODERN)[kind]());
