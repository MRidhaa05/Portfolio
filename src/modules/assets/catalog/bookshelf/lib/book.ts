import * as THREE from "three";

/** A rectangle of a texture, in texture coordinates (v = 0 at the bottom). */
export interface UvRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export interface BookShape {
  /** Thickness, height and depth (spine to page edges), in metres. */
  size: [number, number, number];
  spine: UvRect;
  cover: UvRect;
  /** Plain cover cloth, for the back and the edges. */
  cloth: UvRect;
  /** The page edges: thin lines running up the picture. */
  pages: UvRect;
}

type Point = [number, number, number];

const BOARD = 0.0025;
/** How far the covers stand out past the pages. */
const SQUARE = 0.004;
/** How far the spine curves out. */
const ROUND = 0.006;
const SPINE_STEPS = 6;

/**
 * A closed hardback as one mesh with one texture: cover boards, a rounded spine and the page
 * block between them. It stands up on y = 0 with its spine facing +Z and its front cover +X.
 */
export function createBook({ size: [w, h, d], spine, cover, cloth, pages }: BookShape) {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];

  /** Four corners seen from outside: bottom left, bottom right, top right, top left. */
  const quad = (corners: [Point, Point, Point, Point], normals: Point | [Point, Point], r: UvRect) => {
    const [left, right] = Array.isArray(normals[0]) ? (normals as [Point, Point]) : [normals as Point, normals as Point];
    const n = [left, right, right, left];
    const t = [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      position.push(...corners[i]);
      normal.push(...n[i]);
      uv.push(...t[i]);
    }
  };
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, faces: Partial<Record<"left" | "right" | "top" | "bottom" | "back", UvRect>>) => {
    if (faces.right) quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], faces.right);
    if (faces.left) quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], faces.left);
    if (faces.top) quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], faces.top);
    if (faces.bottom) quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], faces.bottom);
    if (faces.back) quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], faces.back);
  };

  const edge = d / 2 - ROUND; // where the boards meet the spine
  box(w / 2 - BOARD, w / 2, 0, h, -d / 2, edge, { left: cloth, right: cover, top: cloth, bottom: cloth, back: cloth });
  box(-w / 2, -w / 2 + BOARD, 0, h, -d / 2, edge, { left: cloth, right: cloth, top: cloth, bottom: cloth, back: cloth });
  box(-w / 2 + BOARD, w / 2 - BOARD, SQUARE, h - SQUARE, -d / 2 + SQUARE, edge, { top: pages, bottom: pages, back: pages });

  const on = (i: number): { x: number; z: number; n: Point } => {
    const s = (i / SPINE_STEPS) * 2 - 1;
    const slope = (2 * ROUND * s) / (w / 2);
    const length = Math.hypot(slope, 1);
    return { x: (s * w) / 2, z: edge + ROUND * (1 - s * s), n: [slope / length, 0, 1 / length] };
  };
  for (let i = 0; i < SPINE_STEPS; i++) {
    const [a, b] = [on(i), on(i + 1)];
    const u = (k: number) => spine.u0 + ((spine.u1 - spine.u0) * k) / SPINE_STEPS;
    quad([[a.x, 0, a.z], [b.x, 0, b.z], [b.x, h, b.z], [a.x, h, a.z]], [a.n, b.n], { ...spine, u0: u(i), u1: u(i + 1) });
    quad([[a.x, h, a.z], [b.x, h, b.z], [b.x, h, edge], [a.x, h, edge]], [0, 1, 0], cloth);
    quad([[a.x, 0, edge], [b.x, 0, edge], [b.x, 0, b.z], [a.x, 0, a.z]], [0, -1, 0], cloth);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geometry;
}
