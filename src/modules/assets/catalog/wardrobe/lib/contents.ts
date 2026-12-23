import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createCanvasTexture } from "@/shared/three";

/**
 * Everything inside the wardrobe, baked into one mesh that takes its colours from a small
 * chart: a full wardrobe for a single draw call, with the same shader as the wood around it. Measured to fit the closet model's own rails and shelves
 * (metres, wardrobe space; its inside runs from z -0.25 to 0.28).
 */
/** Rails in the closet model: centre height, and what they span. */
const COAT_RAIL = { y: 1.321, x: [-0.93, -0.38] };
const SHIRT_RAIL = { y: 2.029, x: [0.4, 0.93] };
const TROUSER_RAIL = { y: 0.952, x: [0.41, 0.92] };
const RAIL_RADIUS = 0.036;
const FLOOR = 0.061;
/** Tops of the shelves in the middle section (x -0.3 to 0.32), and the long one top left. */
const SHELVES = [0.39, 0.728, 1.067, 1.374, 1.682, 1.958];
const TOP_LEFT_SHELF = 1.528;

type Vec = [number, number, number];
interface Place {
  at?: Vec;
  /** Turn about the vertical axis (radians). */
  turn?: number;
  tilt?: number;
}

/** Cross-section of a soft shape: half sizes along x and z at a height. */
interface Ring {
  y: number;
  x: number;
  z: number;
  /** Shifts the centre. */
  cx?: number;
  cz?: number;
  /** Depth of the folds in the cloth (0–1). */
  fold?: number;
}

/** A closed skin over a stack of ellipses. */
function loft(rings: Ring[], segments = 18, seed = 0) {
  const position: number[] = [];
  const index: number[] = [];
  const first = rings[0];
  const last = rings[rings.length - 1];
  for (const r of [{ ...first, x: 0.0001, z: 0.0001 }, ...rings, { ...last, x: 0.0001, z: 0.0001 }]) {
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const k = 1 + (r.fold ?? 0) * Math.sin(a * 5 + seed * 1.7);
      position.push((r.cx ?? 0) + Math.cos(a) * r.x * k, r.y, (r.cz ?? 0) + Math.sin(a) * r.z);
    }
  }
  for (let j = 0; j <= rings.length; j++) {
    for (let i = 0; i < segments; i++) {
      const [a, b] = [j * segments + i, j * segments + ((i + 1) % segments)];
      const [c, d] = [a + segments, b + segments];
      index.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const box = (w: number, h: number, d: number, r = 0.008) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

/** Colours on the chart: CHART × CHART squares. */
const CHART = 8;

/** Collects coloured parts. */
function createKit() {
  const parts: THREE.BufferGeometry[] = [];
  const chart: string[] = [];
  const matrix = new THREE.Matrix4();
  const put = (g: THREE.BufferGeometry, color: string, place: Place = {}, within: Place = {}) => {
    for (const p of [place, within]) {
      matrix.makeRotationFromEuler(new THREE.Euler(p.tilt ?? 0, p.turn ?? 0, 0, "YXZ")).setPosition(...(p.at ?? [0, 0, 0]));
      g.applyMatrix4(matrix);
    }
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    // Every corner points at the middle of its colour's square.
    if (!chart.includes(color)) chart.push(color);
    const square = chart.indexOf(color);
    const uv = new Float32Array(flat.getAttribute("position").count * 2);
    for (let i = 0; i < uv.length; i += 2) {
      uv[i] = ((square % CHART) + 0.5) / CHART;
      uv[i + 1] = 1 - (Math.floor(square / CHART) + 0.5) / CHART;
    }
    flat.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    parts.push(flat);
  };
  const finish = () => {
    const merged = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    if (chart.length > CHART * CHART) throw new Error(`Wardrobe contents: ${chart.length} colours don't fit on the chart`);
    const colours = createCanvasTexture(CHART * 8, CHART * 8, (ctx) => {
      chart.forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.fillRect((i % CHART) * 8, Math.floor(i / CHART) * 8, 8, 8);
      });
    });
    colours.generateMipmaps = false;
    colours.minFilter = THREE.LinearFilter;
    return {
      geometry: merged,
      colours,
      dispose() {
        merged.dispose();
        colours.dispose();
      },
    };
  };
  return { put, finish };
}
type Put = ReturnType<typeof createKit>["put"];

/** A wire hook over the rail; everything on it hangs from `drop` below the rail's centre. */
function hook(put: Put, on: Place, drop: number) {
  const r = RAIL_RADIUS + 0.006;
  put(new THREE.TorusGeometry(r, 0.003, 5, 12, Math.PI), "#b9bdc4", { turn: Math.PI / 2 }, on);
  put(new THREE.CylinderGeometry(0.003, 0.003, drop, 5), "#b9bdc4", { at: [0, -drop / 2, r] }, on);
  put(new THREE.CylinderGeometry(0.003, 0.003, r, 5), "#b9bdc4", { at: [0, -drop, r / 2], tilt: Math.PI / 2 }, on);
}

interface Garment {
  color: string;
  /** Shoulder to hem. */
  length: number;
  sleeve: number;
  /** Half thickness: 0.022 for a tee, 0.04 for a coat. */
  thick?: number;
  /** Collar, hood or lining colour. */
  trim?: string;
  hood?: boolean;
}

/** A top or coat on a hanger, seen from its sleeve side like in any full wardrobe. */
function hangTop(put: Put, rail: { y: number }, x: number, g: Garment, i: number) {
  const { length: L, thick: t = 0.022, trim = g.color } = g;
  const drop = 0.075;
  const on: Place = { at: [x, rail.y, 0], turn: (((i * 37) % 11) - 5) * 0.022 };
  hook(put, on, drop);
  const hang: Place = { at: [0, -drop, 0] };
  const hung = (geometry: THREE.BufferGeometry, color: string) => {
    geometry.translate(...hang.at!);
    put(geometry, color, on);
  };
  hung(
    loft(
      [
        { y: 0.012, x: t * 0.6, z: 0.05 },
        { y: -0.012, x: t * 0.85, z: 0.1 },
        { y: -0.045, x: t, z: 0.165 },
        { y: -0.1, x: t * 1.1, z: 0.185, fold: 0.05 },
        { y: -L * 0.55, x: t * 1.15, z: 0.175, fold: 0.14 },
        { y: -L * 0.97, x: t * 1.3, z: 0.185, fold: 0.24 },
        { y: -L, x: t * 1.15, z: 0.182, fold: 0.24 },
      ],
      20,
      i,
    ),
    g.color,
  );
  // Collar (or a hood hanging behind it).
  if (g.hood) hung(loft([{ y: 0.03, x: 0.03, z: 0.06, cz: -0.03 }, { y: -0.02, x: 0.042, z: 0.085, cz: -0.05 }, { y: -0.09, x: 0.03, z: 0.06, cz: -0.06 }], 14, i), trim);
  else hung(loft([{ y: 0.022, x: t * 0.75, z: 0.056 }, { y: 0.004, x: t * 0.95, z: 0.066 }], 14), trim);
  for (const side of [1, -1]) {
    const w = t * 1.05;
    const cz = side * 0.178;
    hung(
      loft(
        [
          { y: -0.035, x: w * 0.7, z: 0.025, cz: cz - side * 0.02 },
          { y: -0.075, x: w * 1.12, z: 0.036, cz },
          { y: -0.05 - g.sleeve * 0.6, x: w * 1.05, z: 0.034, cz: cz + side * 0.012, fold: 0.12 },
          { y: -0.05 - g.sleeve, x: w, z: 0.03, cz: cz + side * 0.014 },
        ],
        12,
        i + side,
      ),
      g.color,
    );
    // Cuffs on anything with long sleeves.
    if (g.sleeve > 0.4) hung(loft([{ y: -0.05 - g.sleeve, x: w * 1.03, z: 0.031, cz: cz + side * 0.014 }, { y: -0.085 - g.sleeve, x: w * 0.85, z: 0.026, cz: cz + side * 0.014 }], 12), trim);
  }
}

/** Trousers folded over the bar of a hanger. */
function hangTrousers(put: Put, x: number, color: string, i: number) {
  const on: Place = { at: [x, TROUSER_RAIL.y, 0], turn: (((i * 29) % 7) - 3) * 0.02 };
  hook(put, on, 0.06);
  put(new THREE.CylinderGeometry(0.005, 0.005, 0.34, 8), "#c9a77c", { at: [0, -0.068, 0], tilt: Math.PI / 2 }, on);
  const L = 0.5 + ((i * 13) % 5) * 0.012;
  put(loft([{ y: -0.055, x: 0.008, z: 0.142 }, { y: -0.066, x: 0.019, z: 0.15 }, { y: -0.2, x: 0.021, z: 0.148, fold: 0.06 }, { y: -L, x: 0.024, z: 0.14, fold: 0.12 }], 18, i), color, {}, on);
}

/** Neatly folded clothes, one on the other. */
function stack(put: Put, x: number, y: number, colors: string[], w = 0.25, h = 0.034) {
  colors.forEach((color, i) => {
    const wobble = Math.sin(i * 12.9 + x * 40);
    put(box(w + wobble * 0.006, h, 0.32, h * 0.48), color, { at: [x + wobble * 0.004, y + h * (i + 0.5), 0.03 + wobble * 0.008], turn: wobble * 0.025 });
  });
}

/** A trainer (or, with `shaft`, a boot), toe towards you. */
function shoe(put: Put, at: Place, upper: string, sole: string, shaft = 0) {
  put(box(0.088, 0.026, 0.275, 0.012), sole, { at: [0, 0.013, 0] }, at);
  const foot = loft(
    [
      { y: -0.13, x: 0.026, z: 0.034, cz: -0.034 },
      { y: -0.115, x: 0.037, z: 0.043, cz: -0.043 },
      { y: -0.05, x: 0.038, z: 0.046, cz: -0.046 },
      { y: 0.02, x: 0.039, z: 0.035, cz: -0.036 },
      { y: 0.09, x: 0.042, z: 0.024, cz: -0.025 },
      { y: 0.128, x: 0.028, z: 0.014, cz: -0.015 },
    ],
    14,
  );
  foot.rotateX(Math.PI / 2); // lofted along the foot: heel at the back, toe to the front
  put(foot, upper, { at: [0, 0.02, 0] }, at);
  if (shaft) put(loft([{ y: 0.05, x: 0.036, z: 0.05, cz: -0.075 }, { y: 0.05 + shaft, x: 0.041, z: 0.054, cz: -0.08 }], 14), upper, {}, at);
  put(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 14).scale(1, 1, 1.45), "#17171a", { at: [0, shaft ? 0.052 + shaft : 0.11, -0.082] }, at);
  for (let i = 0; i < 3; i++) put(box(0.04, 0.005, 0.007, 0.002), sole, { at: [0, 0.088 - i * 0.009, -0.012 + i * 0.024], tilt: 0.35 }, at);
}

function pair(put: Put, x: number, y: number, upper: string, sole: string, shaft = 0) {
  for (const side of [-1, 1]) shoe(put, { at: [x + side * 0.049, y, 0.08], turn: side * 0.03 }, upper, sole, shaft);
}

/** A lidded box with a label. */
function lidded(put: Put, at: Vec, [w, h, d]: Vec, body: string, lid: string, turn = 0) {
  const on: Place = { at, turn };
  put(box(w, h, d, 0.005), body, { at: [0, h / 2, 0] }, on);
  put(box(w + 0.01, h * 0.28, d + 0.01, 0.005), lid, { at: [0, h * 0.87, 0] }, on);
  put(box(w * 0.32, h * 0.22, 0.004, 0.001), "#f4f0e6", { at: [0, h * 0.42, d / 2 + 0.001] }, on);
}

function cap(put: Put, at: Vec, color: string, brim: string, turn: number) {
  const on: Place = { at, turn };
  put(new THREE.SphereGeometry(0.088, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.05, 1.1), color, {}, on);
  put(new THREE.SphereGeometry(0.009, 8, 6), brim, { at: [0, 0.093, 0] }, on);
  put(new THREE.CylinderGeometry(0.078, 0.078, 0.007, 20).scale(1, 1, 1.15), brim, { at: [0, 0.006, 0.075], tilt: 0.06 }, on);
}

function headphones(put: Put, at: Vec) {
  const on: Place = { at, turn: 0.35 };
  put(new THREE.TorusGeometry(0.068, 0.008, 8, 22, Math.PI), "#1d1e22", { at: [0, 0.075, 0] }, on);
  for (const side of [-1, 1]) {
    put(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 18).rotateZ(Math.PI / 2), "#1d1e22", { at: [side * 0.064, 0.042, 0] }, on);
    put(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 14).rotateZ(Math.PI / 2), "#c8553d", { at: [side * 0.079, 0.042, 0] }, on);
  }
}

/** Evenly spread positions along a rail. */
const spread = (x: number[], n: number, i: number) => x[0] + 0.03 + ((x[1] - x[0] - 0.06) * i) / (n - 1);

/** Builds the contents. Dispose them when you're done with it. */
export function createContents() {
  const { put, finish } = createKit();

  // Right, top rail: tees, shirts and hoodies.
  const tops: Garment[] = [
    { color: "#1c1c1e", length: 0.64, sleeve: 0.17 },
    { color: "#f2f0ec", length: 0.64, sleeve: 0.17 },
    { color: "#e4d9c4", length: 0.65, sleeve: 0.17 },
    { color: "#2b3a68", length: 0.7, sleeve: 0.5, trim: "#f2f0ec" },
    { color: "#4b8a5e", length: 0.64, sleeve: 0.17 },
    { color: "#9a3346", length: 0.66, sleeve: 0.5, thick: 0.028, hood: true },
    { color: "#8d9096", length: 0.66, sleeve: 0.5, thick: 0.028, trim: "#74777d", hood: true },
    { color: "#6db3de", length: 0.63, sleeve: 0.17, trim: "#f2f0ec" },
  ];
  tops.forEach((g, i) => hangTop(put, SHIRT_RAIL, spread(SHIRT_RAIL.x, tops.length, i), g, i));

  // Right, lower rail: trousers, with trainers underneath.
  const trousers = ["#1d1d21", "#33415c", "#7d9cc0", "#a99d86", "#5d6340", "#4a4c53", "#e6e0d3"];
  trousers.forEach((color, i) => hangTrousers(put, spread(TROUSER_RAIL.x, trousers.length, i), color, i));
  pair(put, 0.47, FLOOR, "#ece8e2", "#ffffff");
  pair(put, 0.665, FLOOR, "#26272b", "#e3b23c");
  pair(put, 0.86, FLOOR, "#3a4d86", "#f2f0ec");

  // Left: coats and jackets, a backpack and a gym bag below.
  const coats: Garment[] = [
    { color: "#b08a5b", length: 1.0, sleeve: 0.56, thick: 0.038, trim: "#8c6b42" },
    { color: "#2c2d32", length: 0.98, sleeve: 0.56, thick: 0.038 },
    { color: "#7a1f2e", length: 0.68, sleeve: 0.52, thick: 0.034, trim: "#e4d9c4" },
    { color: "#4d5a3a", length: 0.7, sleeve: 0.54, thick: 0.036, trim: "#33391f" },
    { color: "#46658f", length: 0.64, sleeve: 0.52, thick: 0.03, trim: "#2f4767" },
    { color: "#d8d2c6", length: 0.7, sleeve: 0.52, thick: 0.032, hood: true },
  ];
  coats.forEach((g, i) => hangTop(put, COAT_RAIL, spread(COAT_RAIL.x, coats.length, i), g, i + 3));
  const pack: Place = { at: [-0.5, FLOOR, 0.06], turn: -0.12 };
  put(box(0.27, 0.4, 0.15, 0.06), "#2f3e4e", { at: [0, 0.2, 0] }, pack);
  put(box(0.2, 0.17, 0.05, 0.022), "#3d5166", { at: [0, 0.13, 0.085] }, pack);
  put(box(0.14, 0.008, 0.006, 0.002), "#c9a77c", { at: [0, 0.185, 0.111] }, pack);
  put(new THREE.TorusGeometry(0.03, 0.007, 6, 14, Math.PI), "#1d2733", { at: [0, 0.395, 0] }, pack);
  pair(put, -0.83, FLOOR, "#6e4526", "#2a1d14", 0.1);

  // Left, on top: storage boxes and a folded blanket.
  lidded(put, [-0.82, TOP_LEFT_SHELF, 0.02], [0.25, 0.2, 0.34], "#d9cfbd", "#c4b69c");
  lidded(put, [-0.82, TOP_LEFT_SHELF + 0.202, 0.01], [0.23, 0.14, 0.32], "#8a9a7b", "#75856a", 0.05);
  stack(put, -0.51, TOP_LEFT_SHELF, ["#c8553d", "#e4d9c4", "#46658f"], 0.28, 0.07);
  cap(put, [-0.51, TOP_LEFT_SHELF + 0.211, 0.05], "#26272b", "#26272b", 0.25);

  // Middle, bottom to top: shoes, shoe boxes, jeans, knits, caps, accessories, towels.
  const [l, r] = [-0.148, 0.166];
  pair(put, l, FLOOR, "#e8e2d6", "#b5303c");
  pair(put, r, FLOOR, "#8b5a3c", "#efe6d6");
  lidded(put, [l, SHELVES[0], 0.03], [0.26, 0.115, 0.31], "#c8553d", "#a8422d");
  lidded(put, [l, SHELVES[0] + 0.118, 0.03], [0.26, 0.115, 0.31], "#26272b", "#e9e4da", 0.03);
  lidded(put, [r, SHELVES[0], 0.03], [0.26, 0.115, 0.31], "#c9a77c", "#b18e62", -0.02);
  stack(put, l, SHELVES[1], ["#2b3854", "#3b5377", "#7d9cc0", "#4a6a94", "#1d1d21"]);
  stack(put, r, SHELVES[1], ["#a99d86", "#5d6340", "#4a4c53", "#e6e0d3"]);
  stack(put, l, SHELVES[2], ["#7a1f2e", "#e4d9c4", "#8d9096", "#3a4d86"], 0.25, 0.046);
  stack(put, r, SHELVES[2], ["#4d5a3a", "#f2f0ec", "#d0a24c"], 0.25, 0.05);
  cap(put, [l, SHELVES[3], -0.01], "#3a4d86", "#2b3a68", -0.3);
  cap(put, [r, SHELVES[3], 0], "#e4d9c4", "#9a3346", 0.3);
  headphones(put, [l, SHELVES[4], 0.08]);
  lidded(put, [0.06, SHELVES[4], 0.06], [0.12, 0.06, 0.12], "#3c2a1e", "#2b1d14", 0.1);
  put(box(0.045, 0.075, 0.03, 0.006), "#c4d8de", { at: [0.18, SHELVES[4] + 0.038, 0.08], turn: 0.3 });
  put(box(0.02, 0.022, 0.02, 0.004), "#1d1e22", { at: [0.18, SHELVES[4] + 0.086, 0.08], turn: 0.3 });
  put(new THREE.CylinderGeometry(0.02, 0.022, 0.09, 14), "#8a5a2c", { at: [0.25, SHELVES[4] + 0.045, 0.05] });
  put(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 12), "#d8b25a", { at: [0.25, SHELVES[4] + 0.102, 0.05] });
  // Rolled towels along the top.
  ["#f2f0ec", "#8a9a7b", "#f2f0ec", "#c9b28f", "#8a9a7b"].forEach((color, i) => {
    put(new THREE.CapsuleGeometry(0.046, 0.2, 4, 14), color, { at: [-0.225 + i * 0.112, SHELVES[5] + 0.048, 0.06], tilt: Math.PI / 2 });
  });

  return finish();
}
