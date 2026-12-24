import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createCanvasTexture } from "@/shared/three";
import { WALL_SHELVES } from "./geometry";

/**
 * What stands on the shelves: headphones, records, a kettlebell and chess pieces on top;
 * prayer beads and books beside the prayer mat. All one mesh: the picture holds a square of
 * each plain colour in its top row, and the cover of the front record below.
 */
const COLOURS = {
  black: "#1b1c20",
  grey: "#4a4d55",
  cyan: "#2fb6c4",
  iron: "#2b2d31",
  red: "#a8322d",
  ivory: "#e9dcc3",
  walnut: "#5d3b27",
  paper: "#e8dfcb",
  green: "#23513f",
  navy: "#22345a",
  ochre: "#bd8a3c",
  plum: "#59304c",
  amber: "#8a4a1e",
  gold: "#c9a45a",
} as const;
type Colour = keyof typeof COLOURS;

const SIZE = 512;
const names = Object.keys(COLOURS) as Colour[];
const CELL = SIZE / 16;
const COVER = { from: CELL * 2, size: SIZE - CELL * 2 } as const;

export function createThingsTexture() {
  return createCanvasTexture(SIZE, SIZE, (ctx) => {
    names.forEach((name, i) => {
      ctx.fillStyle = COLOURS[name];
      ctx.fillRect(i * CELL, 0, CELL, CELL * 2);
    });
    // The record's cover: a low sun over the sea.
    const { from, size } = COVER;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, from, size, size);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, from, 0, from + size);
    sky.addColorStop(0, "#1d1f45");
    sky.addColorStop(0.6, "#c4506a");
    sky.addColorStop(0.62, "#141735");
    sky.addColorStop(1, "#241b48");
    ctx.fillStyle = sky;
    ctx.fillRect(0, from, size, size);
    const [cx, horizon] = [size / 2, from + size * 0.61];
    ctx.fillStyle = "#f4b860";
    ctx.beginPath();
    ctx.arc(cx, horizon, size * 0.27, Math.PI, 0);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const w = size * (0.27 - i * 0.03);
      ctx.fillRect(cx - w, horizon + 12 + i * 19, w * 2, 7);
    }
    ctx.restore();
  });
}

type Triple = [number, number, number];

export function createThings() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (geometry: THREE.BufferGeometry, colour: Colour) => {
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    if (plain !== geometry) geometry.dispose();
    const { uv } = plain.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((names.indexOf(colour) + 0.5) * CELL) / SIZE, 1 - CELL / SIZE);
    parts.push(plain);
    return plain;
  };
  const box = (size: Triple, at: Triple, colour: Colour, radius = 0.002) =>
    add(new RoundedBoxGeometry(...size, 1, Math.min(radius, Math.min(...size) / 2.2)).translate(...at), colour);
  const lathe = (profile: [number, number][], at: Triple, colour: Colour, segments = 24) =>
    add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments).translate(...at), colour);
  const [low, top] = WALL_SHELVES.heights;

  // --- Top: headphones hanging on their stand ---
  {
    const [x, z] = [-0.41, 0.19];
    const turn = (g: THREE.BufferGeometry) => g.rotateY(0.35).translate(x, top, z);
    const R = 0.082;
    const middle = 0.178;
    turn(add(new THREE.CylinderGeometry(0.058, 0.062, 0.012, 32).translate(0, 0.006, 0), "black"));
    turn(add(new THREE.CylinderGeometry(0.007, 0.007, middle + R - 0.018, 12).translate(0, (middle + R - 0.018) / 2 + 0.01, 0), "grey"));
    turn(add(new RoundedBoxGeometry(0.06, 0.012, 0.03, 1, 0.005).translate(0, middle + R - 0.017, 0), "grey"));
    turn(add(new THREE.TorusGeometry(R, 0.0095, 8, 28, Math.PI).scale(1, 1, 1.9).translate(0, middle, 0), "black"));
    for (const side of [-1, 1]) {
      const cup = (r: number, w: number, at: number, colour: Colour) =>
        turn(add(new THREE.CylinderGeometry(r, r, w, 28).rotateZ(Math.PI / 2).scale(1, 1.15, 1).translate(side * at, middle - 0.035, 0), colour));
      cup(0.037, 0.022, R - 0.02, "grey");
      cup(0.04, 0.024, R + 0.002, "black");
      cup(0.031, 0.004, R + 0.0155, "cyan");
      cup(0.026, 0.006, R + 0.0165, "black");
    }
  }

  // --- Top: records leaning against the wall, the best cover in front ---
  {
    const side = 0.3;
    const lean = -0.17;
    (["navy", "ochre", "red"] as const).forEach((colour, i) =>
      add(new THREE.BoxGeometry(side, side, 0.004).translate(0, side / 2, 0).rotateX(lean).translate(-0.115 + i * 0.022, top + 0.001, 0.082 + i * 0.007), colour),
    );
    const sleeve = new THREE.Matrix4().makeRotationX(lean).setPosition(-0.045, top + 0.001, 0.104);
    add(new THREE.BoxGeometry(side, side, 0.004).translate(0, side / 2, 0).applyMatrix4(sleeve), "ivory");
    const cover = new THREE.PlaneGeometry(side, side).translate(0, side / 2, 0.0024).applyMatrix4(sleeve).toNonIndexed();
    const { uv } = cover.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * COVER.size) / SIZE, (uv.getY(i) * COVER.size) / SIZE);
    parts.push(cover);
  }

  // --- Top: a kettlebell ---
  {
    const at: Triple = [0.23, top, 0.2];
    lathe([[0, 0], [0.045, 0], [0.066, 0.02], [0.076, 0.048], [0.074, 0.078], [0.058, 0.108], [0.034, 0.126], [0, 0.132]], at, "iron", 32);
    lathe([[0.0762, 0.044], [0.0775, 0.05], [0.0775, 0.064], [0.0762, 0.07]], at, "red", 32);
    const handle = new THREE.CatmullRomCurve3([[-0.036, 0.1], [-0.05, 0.135], [-0.042, 0.172], [0, 0.184], [0.042, 0.172], [0.05, 0.135], [0.036, 0.1]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    add(new THREE.TubeGeometry(handle, 24, 0.0115, 10).rotateY(0.4).translate(...at), "iron");
  }

  // --- Top: a big queen and pawn ---
  const foot: [number, number][] = [[0, 0], [0.031, 0], [0.031, 0.008], [0.026, 0.014], [0.027, 0.02], [0.018, 0.028]];
  lathe([...foot, [0.012, 0.045], [0.0095, 0.09], [0.012, 0.108], [0.02, 0.112], [0.02, 0.117], [0.012, 0.121], [0.014, 0.135], [0.021, 0.155], [0.016, 0.153], [0.007, 0.16], [0.007, 0.164], [0.0085, 0.169], [0.006, 0.175], [0, 0.177]], [0.4, top, 0.16], "ivory");
  lathe([...foot, [0.013, 0.036], [0.0095, 0.062], [0.017, 0.067], [0.017, 0.071], [0.01, 0.075], [0.0165, 0.086], [0.0175, 0.095], [0.0135, 0.106], [0, 0.112]], [0.475, top, 0.225], "walnut");

  // --- Bottom: prayer beads in a loose loop, 33 with a tassel ---
  {
    const [x, z] = [-0.4, 0.2];
    const y = low + 0.0068;
    for (let i = 0; i < 33; i++) {
      const a = (i / 33) * Math.PI * 2;
      const r = 1 + 0.12 * Math.sin(a * 2 + 0.6) + 0.06 * Math.sin(a * 3);
      const marker = i % 11 === 0;
      add(new THREE.SphereGeometry(marker ? 0.0052 : 0.0068, 8, 6).translate(x + 0.082 * r * Math.sin(a), y, z - 0.058 * r * Math.cos(a)), marker ? "gold" : "amber");
    }
    const front = z + 0.07;
    add(new THREE.CylinderGeometry(0.0035, 0.005, 0.022, 10).rotateX(Math.PI / 2).translate(x, y, front + 0.008), "gold");
    add(new THREE.ConeGeometry(0.009, 0.045, 10).rotateX(-Math.PI / 2).scale(1, 0.6, 1).translate(x, y - 0.001, front + 0.038), "green");
  }

  // --- Bottom: a few books, spines out ---
  let x = 0.31;
  for (const [thick, height, deep, colour] of [[0.034, 0.232, 0.16, "green"], [0.026, 0.21, 0.15, "ochre"], [0.042, 0.24, 0.17, "navy"], [0.03, 0.2, 0.145, "plum"], [0.036, 0.222, 0.16, "red"]] as const) {
    const front = 0.29;
    const centre = x + thick / 2;
    for (const s of [-1, 1]) box([0.003, height, deep], [centre + s * (thick / 2 - 0.0015), low + height / 2, front - deep / 2], colour, 0.001);
    box([thick, height, 0.004], [centre, low + height / 2, front - 0.002], colour, 0.0015);
    box([thick - 0.006, height - 0.008, deep - 0.01], [centre, low + height / 2, front - deep / 2 - 0.001], "paper", 0.001);
    for (const at of [0.8, 0.74, 0.16]) box([thick * 0.98, 0.0028, 0.002], [centre, low + height * at, front + 0.0003], "gold", 0.0004);
    x += thick + 0.0015;
  }

  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}
