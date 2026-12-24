import * as THREE from "three";
import { createCanvasTexture } from "@/shared/three";
import { createRandom } from "@/shared/lib";
import { createParts } from "../../../lib/parts";
import { TURNTABLE } from "./dimensions";

const { width: W, depth: D, bottom, top, record: R } = TURNTABLE;
/** The tonearm turns here… */
const PIVOT = new THREE.Vector3(0.165, top + 0.043, -0.095);
/** …and its needle rests here, on the record. */
const NEEDLE = new THREE.Vector3(R.x + 0.072, R.y, R.z + 0.076);
/** The knobs at the front right. */
const KNOB = { x: 0.185, z: D / 2 - 0.045 };

/** The plinth. */
export function createPlinth() {
  const plinth = createParts();
  plinth.box([W, top - bottom, D], [0, (top + bottom) / 2, 0], 0.008);
  return plinth.merge();
}

/** Bare metal: platter, spindle, tonearm, switches and hinges. */
export function createTurntableMetal() {
  const metal = createParts();
  const { x, z } = R;
  metal.add(new THREE.CylinderGeometry(0.153, 0.156, 0.016, 64), [x, top + 0.013, z]);
  metal.add(new THREE.CylinderGeometry(0.003, 0.0035, 0.012, 12), [x, R.y + 0.005, z]);
  // Dots around the platter's edge, for checking its speed.
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    metal.add(new THREE.BoxGeometry(0.002, 0.004, 0.005).rotateY(-a), [x + Math.cos(a) * 0.1555, top + 0.014, z + Math.sin(a) * 0.1555]);
  }

  // Tonearm: base, pillar and gimbal, then an S-shaped tube down to the headshell.
  metal.add(new THREE.CylinderGeometry(0.032, 0.034, 0.008, 40), [PIVOT.x, top + 0.004, PIVOT.z]);
  metal.add(new THREE.CylinderGeometry(0.013, 0.015, 0.028, 24), [PIVOT.x, top + 0.02, PIVOT.z]);
  metal.add(new THREE.TorusGeometry(0.015, 0.003, 8, 28).rotateY(Math.atan2(NEEDLE.x - PIVOT.x, NEEDLE.z - PIVOT.z)), PIVOT.toArray());
  const along = NEEDLE.clone().sub(PIVOT).setY(0).normalize();
  const side = new THREE.Vector3(along.z, 0, -along.x);
  const reach = Math.hypot(NEEDLE.x - PIVOT.x, NEEDLE.z - PIVOT.z);
  const at = (d: number, sideways: number, y: number) => new THREE.Vector3(PIVOT.x, y, PIVOT.z).addScaledVector(along, d).addScaledVector(side, sideways);
  const head = NEEDLE.y + 0.012;
  const tube = new THREE.CatmullRomCurve3([
    at(-0.045, 0, PIVOT.y),
    at(0.02, 0, PIVOT.y),
    at(reach * 0.45, 0.004, PIVOT.y - 0.004),
    at(reach * 0.68, 0.014, PIVOT.y - 0.009),
    at(reach - 0.03, 0.004, head + 0.002),
  ]);
  metal.add(new THREE.TubeGeometry(tube, 40, 0.0036, 10));
  // Switches: speed knob, two buttons, and the arm's lift lever.
  metal.add(new THREE.CylinderGeometry(0.015, 0.016, 0.012, 36), [KNOB.x, top + 0.006, KNOB.z]);
  for (const i of [1, 2]) metal.add(new THREE.CylinderGeometry(0.006, 0.0065, 0.005, 20), [KNOB.x, top + 0.0025, KNOB.z - 0.008 - i * 0.022]);
  metal.add(new THREE.CylinderGeometry(0.0016, 0.0016, 0.034, 8).rotateX(Math.PI / 2.6), [PIVOT.x + 0.026, top + 0.018, PIVOT.z + 0.03]);
  for (const s of [-1, 1]) metal.box([0.03, 0.012, 0.014], [s * 0.14, top + 0.002, -D / 2 + 0.004]);
  return metal.merge();
}

/** Black rubber and plastic: feet, slip mat, counterweight, headshell and cartridge. */
export function createTurntableBlack() {
  const black = createParts();
  for (const x of [-1, 1]) for (const z of [-1, 1]) black.add(new THREE.CylinderGeometry(0.022, 0.018, bottom + 0.002, 24), [x * (W / 2 - 0.045), bottom / 2 + 0.001, z * (D / 2 - 0.045)]);
  black.add(new THREE.CylinderGeometry(0.149, 0.149, 0.003, 64), [R.x, top + 0.0222, R.z]);

  const yaw = Math.atan2(NEEDLE.x - PIVOT.x, NEEDLE.z - PIVOT.z);
  const along = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const weight = PIVOT.clone().addScaledVector(along, -0.045);
  black.add(new THREE.CylinderGeometry(0.0145, 0.0145, 0.028, 28).rotateX(Math.PI / 2).rotateY(yaw), weight.toArray());
  const shell = NEEDLE.clone().addScaledVector(along, -0.012);
  black.add(new THREE.BoxGeometry(0.017, 0.004, 0.042).rotateY(yaw), [shell.x, NEEDLE.y + 0.013, shell.z]);
  black.add(new THREE.BoxGeometry(0.014, 0.008, 0.018).rotateY(yaw), [NEEDLE.x, NEEDLE.y + 0.007, NEEDLE.z]);
  // Rest that holds the arm when nothing is playing.
  black.box([0.008, 0.034, 0.008], [PIVOT.x + 0.004, top + 0.017, PIVOT.z + 0.1]);
  return black.merge();
}

/** The clear dust cover, propped open at the back. */
export function createDustCover() {
  const cover = createParts();
  const [w, h, d, t] = [W - 0.012, 0.05, D - 0.012, 0.003];
  cover.box([w, t, d], [0, h - t / 2, d / 2], 0.001);
  for (const s of [-1, 1]) cover.box([t, h - t, d], [s * (w / 2 - t / 2), (h - t) / 2, d / 2], 0.001);
  for (const z of [t / 2, d - t / 2]) cover.box([w - t * 2, h - t, t], [0, (h - t) / 2, z], 0.001);
  const open = THREE.MathUtils.degToRad(76);
  return cover.merge().rotateX(-open).translate(0, top + 0.004, -D / 2 + 0.012);
}

/** The record. Its edge takes the texture's black corner, so the label doesn't show there. */
export function createRecord() {
  const disc = new THREE.CylinderGeometry(R.radius, R.radius, 0.0024, 72);
  const { normal, uv } = disc.attributes;
  for (let i = 0; i < uv.count; i++) if (Math.abs(normal.getY(i)) < 0.5) uv.setXY(i, 0.01, 0.01);
  return disc;
}

/** The record's face: grooves with darker gaps between songs, and a printed label. */
export function createRecordTexture() {
  const size = 1024;
  const c = size / 2;
  return createCanvasTexture(size, size, (ctx) => {
    const random = createRandom(3);
    const ring = (radius: number, colour: string, width: number) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(c, c, radius, 0, Math.PI * 2);
      ctx.stroke();
    };
    ctx.fillStyle = "#121214";
    ctx.fillRect(0, 0, size, size);
    for (let r = 190; r < 498; r += 2.5) {
      const shade = 22 + Math.floor(random() * 26);
      ring(r, `rgb(${shade},${shade},${shade + 3})`, 1.4);
    }
    for (const r of [248, 301, 349, 408, 455]) ring(r, "#0a0a0b", 6);

    const disc = (radius: number, colour: string) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(c, c, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    disc(170, "#c4303b");
    ring(160, "#f0dfc4", 3);
    ring(60, "#a32530", 3);
    ctx.fillStyle = "#f0dfc4";
    ctx.textAlign = "center";
    ctx.font = "700 40px system-ui, sans-serif";
    ctx.fillText("SIDE A", c, c - 88);
    ctx.font = "500 24px system-ui, sans-serif";
    ctx.fillText("33⅓ RPM", c, c + 104);
    ctx.fillText("STEREO", c, c + 134);
    disc(9, "#0a0a0b");
  });
}
