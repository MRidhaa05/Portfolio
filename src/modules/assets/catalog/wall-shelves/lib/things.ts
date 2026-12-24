import * as THREE from "three";
import { createParts } from "../../../lib/parts";
import { WALL_SHELVES } from "./geometry";
import { amberArea, BANDS, BOOKS, clothArea, COVER, PAGES, SILK, SIZE, spineArea, type Area } from "./picture";

/** What stands beside the prayer mat: prayer beads on a brass tray, and bound books. */
const TOP = WALL_SHELVES.height;

/** Maps a geometry's 0 to 1 texture coordinates onto part of the picture. */
function paint(geometry: THREE.BufferGeometry, { x, y, w, h }: Area) {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 2 + uv.getX(i) * (w - 4)) / SIZE, 1 - (y + h - 2 - uv.getY(i) * (h - 4)) / SIZE);
  return geometry;
}

// ---------------------------------------------------------------- books

const SHELF = { from: 0.29, front: 0.3, gap: 0.0012 } as const;
/** Thickness of a cover, how far it stands out past the pages, and how far the spine curves out. */
const COVERS = { board: 0.0028, square: 0.0035, round: 0.0085 } as const;

/** The upper face of a half cylinder is a slice of a disc, so it takes plain cloth instead of the spine's picture. */
function spine(radius: number, height: number, bulge: number, side: Area, ends: Area) {
  const g = new THREE.CylinderGeometry(radius, radius, height, 12, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, bulge / radius).toNonIndexed();
  const { uv, normal } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const r = Math.abs(normal.getY(i)) > 0.5 ? ends : side;
    uv.setXY(i, (r.x + 2 + uv.getX(i) * (r.w - 4)) / SIZE, 1 - (r.y + r.h - 2 - uv.getY(i) * (r.h - 4)) / SIZE);
  }
  return g;
}

export function createBooks() {
  const parts = createParts();
  let x: number = SHELF.from;
  BOOKS.forEach(({ size: [w, h, d] }, i) => {
    const cloth = clothArea(i);
    const { board, square, round } = COVERS;
    const joint = SHELF.front - round; // where the covers meet the spine
    const centre = x + w / 2;
    for (const side of [-1, 1]) {
      parts.add(paint(new THREE.BoxGeometry(board, h, d - round), cloth), [centre + side * (w / 2 - board / 2), TOP + h / 2, joint - (d - round) / 2]);
    }
    if (i === 0) parts.add(paint(new THREE.PlaneGeometry(d - round, h).rotateY(-Math.PI / 2), COVER), [x - 0.0002, TOP + h / 2, joint - (d - round) / 2]);
    parts.add(paint(new THREE.BoxGeometry(w - board * 2, h - square * 2, d - round - square), PAGES), [centre, TOP + h / 2, joint - (d - round - square) / 2]);
    parts.add(spine(w / 2, h, round, spineArea(i), cloth), [centre, TOP + h / 2, joint]);
    for (const at of BANDS) parts.add(spine(w / 2 + 0.0004, 0.0052, round + 0.0018, cloth, cloth), [centre, TOP + h * at, joint]);
    x += w + SHELF.gap;
  });
  return parts.merge();
}

// ---------------------------------------------------------------- prayer beads

const TRAY = { x: -0.4, z: 0.185, radius: 0.118, floor: 0.004 } as const;
const BEAD = { count: 33, radius: 0.0078 } as const;

/** The loop the beads lie in, slightly uneven like a string put down by hand. Starts at the back. */
function loop() {
  const points = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const r = 0.0835 * (1 + 0.05 * Math.sin(a * 2 + 0.7) + 0.025 * Math.sin(a * 3));
    return new THREE.Vector3(TRAY.x + r * Math.sin(a), TOP + TRAY.floor + BEAD.radius, TRAY.z - r * 0.95 * Math.cos(a));
  });
  return new THREE.CatmullRomCurve3(points, true);
}

/** Amber beads and the silk tassel. */
export function createBeads() {
  const parts = createParts();
  const curve = loop();
  const up = new THREE.Vector3(0, 1, 0);
  const place = (g: THREE.BufferGeometry, at: number) => {
    const p = curve.getPointAt(at);
    return parts.add(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, curve.getTangentAt(at))), [p.x, p.y, p.z]);
  };
  // The gap left at the start is for the long bead that the tassel hangs from.
  for (let i = 0; i < BEAD.count; i++) place(paint(new THREE.SphereGeometry(BEAD.radius, 12, 8).scale(1, 0.92, 1), amberArea(i * 5 + (i % 3))), (i + 1) / (BEAD.count + 1));

  const start = curve.getPointAt(0);
  const y = TOP + TRAY.floor;
  const long = [[0, 0], [0.0045, 0.001], [0.0068, 0.008], [0.0052, 0.017], [0.0036, 0.023], [0.0046, 0.026], [0, 0.028]].map(([r, h]) => new THREE.Vector2(r, h));
  parts.add(paint(new THREE.LatheGeometry(long, 14).rotateX(Math.PI / 2), amberArea(1)), [start.x, y + 0.0078, start.z]);
  // Loose silk threads, fanning out over the tray.
  for (let i = 0; i < 26; i++) {
    const s = (i / 25) * 2 - 1;
    const lift = 0.0014 + 0.0042 * (1 - s * s) * ((i * 7) % 5) / 4;
    const from = new THREE.Vector3(start.x + s * 0.0028, y + 0.0062, start.z + 0.034);
    const to = new THREE.Vector3(start.x + s * 0.015 + 0.004, y + lift, start.z + 0.088 - s * s * 0.004);
    const middle = from.clone().lerp(to, 0.45).setX(start.x + s * 0.0095).setY(y + 0.0045 + lift / 2);
    parts.add(paint(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, middle, to), 4, 0.0009, 3), SILK));
  }
  return parts.merge();
}

/** The tray, the beads' brass fittings and the bookend. */
export function createBrass() {
  const parts = createParts();
  const { radius: R, floor } = TRAY;
  const tray = [[0, 0.0005], [R - 0.012, 0.0005], [R - 0.003, 0.006], [R, 0.0135], [R - 0.0016, 0.0145], [R - 0.0045, 0.0085], [R - 0.0125, floor], [0, floor]].map(([r, h]) => new THREE.Vector2(r, h));
  parts.add(new THREE.LatheGeometry(tray, 48), [TRAY.x, TOP, TRAY.z]);

  // Small discs between each eleven beads, and the cap that holds the tassel.
  const curve = loop();
  const up = new THREE.Vector3(0, 1, 0);
  for (const at of [11.5, 22.5]) {
    const p = curve.getPointAt(at / (BEAD.count + 1));
    const turn = new THREE.Quaternion().setFromUnitVectors(up, curve.getTangentAt(at / (BEAD.count + 1)));
    parts.add(new THREE.CylinderGeometry(0.0068, 0.0068, 0.0024, 14).applyQuaternion(turn), [p.x, p.y, p.z]);
  }
  const start = curve.getPointAt(0);
  const cap = [[0, 0], [0.003, 0.0002], [0.0052, 0.003], [0.0044, 0.006], [0.0052, 0.009], [0, 0.0092]].map(([r, h]) => new THREE.Vector2(r, h));
  parts.add(new THREE.LatheGeometry(cap, 14).rotateX(Math.PI / 2), [start.x, TOP + floor + 0.0065, start.z + 0.0265]);

  // The bookend: a bent plate with a rounded top, its foot under the last books.
  const end = BOOKS.reduce<number>((x, b) => x + b.size[0] + SHELF.gap, SHELF.from);
  const shape = new THREE.Shape().moveTo(-0.05, 0).lineTo(0.05, 0).lineTo(0.05, 0.09).absarc(0, 0.09, 0.05, 0, Math.PI, false).closePath();
  parts.add(new THREE.ExtrudeGeometry(shape, { depth: 0.0022, bevelEnabled: false, curveSegments: 18 }).rotateY(Math.PI / 2), [end, TOP, 0.215]);
  parts.box([0.05, 0.0014, 0.1], [end + 0.025, TOP + 0.0007, 0.215], 0.0005);
  return parts.merge();
}
