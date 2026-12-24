"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { createCanvasTexture, useDisposable } from "@/shared/three";
import { Cloth, layOver, type ClothBox, type ClothCapsule } from "../lib/cloth";
import { DUVET, layDuvet, paintQuilt, SEGMENTS } from "./Bed";

const NX = SEGMENTS.across + 1;
const NY = SEGMENTS.along + 1;
const HALF_ACROSS = DUVET.halfWidth + (Math.PI / 2) * DUVET.edgeRadius + DUVET.sideDrop;
const SPACING_X = (2 * HALF_ACROSS) / SEGMENTS.across;
const SPACING_Y = (DUVET.length + DUVET.footDrop) / SEGMENTS.along;

/** What the duvet lies on (bed space, measured from the bed model). */
const BOXES: ClothBox[] = [
  { min: [-0.97, 0.15, -0.785], max: [0.96, 0.57, 0.785] }, // mattress
  { min: [-1.08, 0, -0.92], max: [-0.97, 0.8, 0.92] }, // headboard
  { min: [0.96, 0, -0.92], max: [1.08, 0.444, 0.92] }, // footboard
  // Side rails (and the gap between them and the mattress), so it drapes over them.
  { min: [-0.97, 0.1, 0.785], max: [0.96, 0.44, 0.92] },
  { min: [-0.97, 0.1, -0.92], max: [0.96, 0.44, -0.785] },
];
const PILLOWS: ClothCapsule[] = [
  { a: [-0.78, 0.585, -0.7], b: [-0.78, 0.585, -0.12], r: 0.055 },
  { a: [-0.78, 0.585, 0.12], b: [-0.78, 0.585, 0.7], r: 0.055 },
];

/** The row along the fold while you sleep (tucked across your chest): held there so it can't creep up over your face. */
/** Fabric length (from the end over the foot) before the fold while you sleep: the fold lies across your chest. */
const SLEEP_COVER = 1.42;
const FOLD_ROW = Math.round((SLEEP_COVER / (DUVET.length + DUVET.footDrop)) * SEGMENTS.along);
/** Where the flat duvet starts, before it drops onto the bed: its foot end, and its height. */
const DROP = { foot: 1.12, height: 1.0 } as const;
/** Simulated steps for it to drop and settle when the room opens. */
const PREP_STEPS = { asleep: 110, up: 400 } as const;

/** The duvet held flat above the bed, its top part folded back (it then drops into place). */
function flatDuvet(target: Float32Array) {
  for (let a = 0; a < NY; a++) {
    const t = (a / SEGMENTS.along) * (DUVET.length + DUVET.footDrop);
    const folded = t > SLEEP_COVER;
    const x = folded ? DROP.foot - SLEEP_COVER + (t - SLEEP_COVER) : DROP.foot - t;
    const y = DROP.height + (folded ? 0.06 : 0);
    for (let c = 0; c < NX; c++) {
      const v = (a * NX + c) * 3;
      target[v] = x;
      target[v + 1] = y;
      target[v + 2] = -HALF_ACROSS + c * SPACING_X;
    }
  }
}

/**
 * Making the bed (optional, after you're up): the duvet is straightened out — lifted
 * and laid flat, reaching the pillows with the top folded back — then each corner's
 * overhang is tucked under the mattress. Corners, bed space: 0 foot −Z, 1 foot +Z,
 * 2 head −Z, 3 head +Z.
 */
export interface BedMaking {
  spread: boolean;
  tucked: readonly boolean[];
}
const MADE_COVER = 1.6;
export const BED_CORNERS: readonly { x: number; z: number }[] = [
  { x: DUVET.foot, z: -DUVET.halfWidth },
  { x: DUVET.foot, z: DUVET.halfWidth },
  { x: DUVET.foot - MADE_COVER, z: -DUVET.halfWidth },
  { x: DUVET.foot - MADE_COVER, z: DUVET.halfWidth },
];
const SPREAD_TIME = 1.1;
const TUCK_TIME = 0.45;
/**
 * How far along the side (and across the foot) a tuck pulls the overhang in, from its
 * corner: all of it out to `full`, fading out by `full + fade` — so with both corners
 * on a side tucked, the whole side is.
 */
const TUCK_REACH = { along: { full: 0.85, fade: 0.4 }, across: { full: 0.8, fade: 0.4 } } as const;
const reach = (d: number, r: { full: number; fade: number }) => 1 - smooth(clamp01((d - r.full) / r.fade));
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

let madeShape: Float32Array | null = null;
/** The neatly made duvet (computed once). */
function made() {
  if (!madeShape) {
    madeShape = new Float32Array(NX * NY * 3);
    layDuvet(madeShape, 0, 0, MADE_COVER);
  }
  return madeShape;
}

/** Writes the duvet part-way from `from` to made, with each corner tucked by `tuck[c]` (0–1). */
function makingShape(out: Float32Array, from: Float32Array, spread: number, tuck: readonly number[]) {
  const target = made();
  const e = smooth(spread);
  const lift = Math.sin(Math.PI * e) * 0.35; // flicked up into the air, then laid down
  const { halfWidth: w, top, foot } = DUVET;
  for (let v = 0; v < out.length; v += 3) {
    let x = from[v] + (target[v] - from[v]) * e;
    let y = from[v + 1] + (target[v + 1] - from[v + 1]) * e + lift;
    let z = from[v + 2] + (target[v + 2] - from[v + 2]) * e;
    // The folded-over top lies on the rest of the duvet, so it is tucked outside it.
    const folded = Math.floor(v / 3 / NX) * SPACING_Y - DUVET.footDrop > MADE_COVER;
    for (let c = 0; c < 4; c++) {
      const { x: cx, z: cz } = BED_CORNERS[c];
      const side = Math.sign(cz);
      // Only this corner's side (the centre line, z = 0, counts as the +Z side: with
      // Math.sign it belonged to neither, so it was never tucked and hung out as a flap).
      if ((z < 0 ? -1 : 1) !== side || y > top + (folded ? DUVET.fold : 0) + 0.01) continue;
      const u = smooth(clamp01(tuck[c]));
      // Untucked, the overhang near a corner hangs loose — longer, flared out and wavy;
      // tucked, it's pulled tight into the gap between the mattress and the frame.
      const loose = e * (1 - u);
      if (Math.abs(z) > w - 0.02) {
        const near = reach(Math.abs(x - cx), TUCK_REACH.along);
        const hang = top - y; // how far down the side this point is
        z += side * near * loose * (0.05 + 0.05 * Math.sin(x * 23)) * clamp01(hang / 0.2);
        y -= near * loose * 0.1 * clamp01(hang / 0.2);
        const k = u * near;
        // the overhang is pushed down into the gap between the mattress and the side rail,
        // so it ends neatly at the rail instead of hanging loose
        z += (side * Math.min(Math.abs(z), folded ? 0.915 : 0.9) - z) * k;
        y += (Math.max(y, folded ? 0.46 : 0.2) - y) * k;
      }
      if (c < 2 && x > foot - 0.01) {
        const near = reach(w - Math.abs(z), TUCK_REACH.across);
        x += near * loose * 0.05;
        y -= near * loose * 0.06;
        const k = u * near;
        // pulled down over the mattress end and pushed in behind the footboard: the drop
        // is stretched downwards (the top edge stays put, the hem ends well below the top of
        // the footboard), so no mattress shows between them, even looking down from above.
        const down = top - y;
        x += (Math.min(x, 0.985) - x) * k;
        y = Math.max(0.17, y - (down * 1.6 + 0.25 * smooth(clamp01((down - 0.03) / 0.04))) * k);
      }
    }
    out[v] = x;
    out[v + 1] = y;
    out[v + 2] = z;
  }
}

/** Seconds the throw-back takes at most (it follows `progress`, but never jumps). */
const THROW_RATE = 1.25;
const smooth = (x: number) => x * x * (3 - 2 * x);

interface Sim {
  cloth: Cloth;
  /** How far the throw-back has got (follows `progress` smoothly). */
  done: number;
  /** Top edge's positions when the throw started (it's carried from there). */
  from: Float32Array | null;
  awake: boolean;
  still: number;
  /** Working out the thrown-back look out of sight (page opened after you're up). */
  /** Dropping into place / being thrown back out of sight when the room opens. */
  prepping: "asleep" | "up" | null;
  steps: number;
}

/** One simulation step: carry the top edge if it's being thrown, then move the cloth. */
function advance(s: Sim, target: number, under: ClothCapsule[], dt: number) {
  const { cloth } = s;
  // Throwing it back: the top edge is carried up, over and down onto the foot half.
  if (target > s.done + 1e-4) {
    s.done = Math.min(target, s.done + dt * THROW_RATE);
    s.awake = true;
    if (!s.from) {
      s.from = cloth.pos.slice((NY - 1) * NX * 3);
      for (let i = 0; i < NX; i++) cloth.pin(FOLD_ROW * NX + i, null);
    }
  }
  if (s.from) {
    const e = smooth(s.done);
    for (let i = 0; i < NX; i++) {
      const k = i * 3;
      // Thrown off in a hurry: skewed (one side lands further down the bed than the
      // other) and pushed a little to one side, so the bed is obviously slept in — but
      // never far enough to slide off onto the floor.
      const across = i / (NX - 1);
      const x = s.from[k] + (0.08 + 0.62 * across - s.from[k]) * e;
      const y = s.from[k + 1] + (0.7 - s.from[k + 1]) * e + Math.sin(Math.PI * e) * (0.32 + 0.2 * across);
      const z = s.from[k + 2] * (1 - 0.15 * e) + 0.18 * e;
      cloth.pin((NY - 1) * NX + i, [x, y, z]);
    }
    if (s.done >= 1 && target >= 1) {
      for (let i = 0; i < NX; i++) cloth.pin((NY - 1) * NX + i, null);
      s.from = null;
    }
  }
  if (!s.awake) return;
  cloth.step(1 / 60, 8, BOXES, target < 0.02 ? [...PILLOWS, ...under] : PILLOWS);
  if (target < 0.02 && !s.from) {
    // Asleep: the foot end is tucked in, so the cover can't slide up over your face.
    for (let a = 0; a <= 3; a++) {
      const minX = DROP.foot - (a / SEGMENTS.along) * (DUVET.length + DUVET.footDrop) - 0.02;
      for (let i = 0; i < NX; i++) cloth.holdX(a * NX + i, minX);
    }
  }
  // Rest once nothing has moved for a while.
  s.still = !s.from && cloth.motion < 0.0004 ? s.still + 1 : 0;
  if (s.still > 45) s.awake = false;
}

/**
 * The duvet as real cloth: it drapes over the mattress, the pillows and you (`bodies`,
 * capsules in bed space, while you sleep), and when `progress` goes 0 → 1 its top edge
 * is grabbed and thrown back towards the foot, where it folds over onto itself. It
 * simulates only while something is moving, then rests.
 */
export function BedBlanket({ progress, bodies = [], making }: { progress: number; bodies?: ClothCapsule[]; making?: BedMaking }) {
  const mesh = useRef<THREE.Mesh>(null);
  const sim = useRef<Sim | null>(null);
  const input = useRef({ progress, bodies, making });
  /** Bed-making animation: the messy shape it started from, and how far each step has got. */
  const tidy = useRef<{ from: Float32Array; shape: Float32Array; spread: number; tuck: number[] } | null>(null);
  const geometry = useDisposable(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NX * NY * 3), 3));
    const uv = new Float32Array(NX * NY * 2);
    const index: number[] = [];
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        uv[(j * NX + i) * 2] = i / (NX - 1);
        uv[(j * NX + i) * 2 + 1] = j / (NY - 1);
        if (i < NX - 1 && j < NY - 1) {
          const a = j * NX + i;
          index.push(a, a + 1, a + NX, a + 1, a + NX + 1, a + NX);
        }
      }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    return g;
  });
  const quilt = useDisposable(() => {
    const texture = createCanvasTexture(512, 512, paintQuilt);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4.5, 6);
    texture.anisotropy = 8;
    return texture;
  });

  useEffect(() => {
    input.current = { progress, bodies, making };
    if (sim.current) sim.current.awake = true;
  }, [progress, bodies, making]);

  const show = (shape: Cloth | Float32Array) => {
    const g = mesh.current?.geometry;
    if (!g) return;
    const attribute = g.attributes.position as THREE.BufferAttribute;
    (attribute.array as Float32Array).set(shape instanceof Cloth ? shape.pos : shape);
    attribute.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  };

  /**
   * When the room opens (or you go back to bed): the duvet drops onto the bed — over
   * you if you're asleep — and, if you're already up, is thrown back, all simulated
   * out of sight over a few frames while a ready-made shape stands in.
   */
  const reset = (up: boolean) => {
    const cloth = sim.current?.cloth ?? new Cloth(NX, NY, SPACING_X, SPACING_Y);
    const start = new Float32Array(NX * NY * 3);
    flatDuvet(start);
    cloth.setPositions(start);
    for (let i = 0; i < cloth.count; i++) cloth.pin(i, null);
    sim.current = { cloth, done: 0, from: null, awake: true, still: 0, prepping: up ? "up" : "asleep", steps: 0 };
    tidy.current = null;
    layDuvet(start, up ? 1 : 0, 0.25);
    if (!up) layOver(start, input.current.bodies);
    show(start);
  };

  useLayoutEffect(() => {
    reset(input.current.progress >= 0.5);
    // Only on mount; later changes are simulated.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, delta) => {
    const s = sim.current;
    if (!s) return;
    const { progress: target, bodies: under } = input.current;
    if (s.prepping) {
      // A few milliseconds of simulation per frame until it has settled.
      const started = performance.now();
      const up = s.prepping === "up";
      while (s.prepping && performance.now() - started < 6) {
        advance(s, up ? 1 : 0, under, 1 / 60);
        s.awake = true;
        if (++s.steps >= PREP_STEPS[s.prepping] || (up && s.done >= 1 && !s.from && s.cloth.motion < 0.0006)) s.prepping = null;
      }
      if (s.prepping) return;
      if (!up) {
        // Asleep: the fold and the top edge stay tucked across your chest, so the cover
        // can't creep up over your face.
        for (const row of [FOLD_ROW, NY - 1])
          for (let i = 0; i < NX; i++) {
            const k = (row * NX + i) * 3;
            s.cloth.pin(row * NX + i, [s.cloth.pos[k], s.cloth.pos[k + 1], s.cloth.pos[k + 2]]);
          }
      }
      show(s.cloth);
      return;
    }
    // Back in bed (e.g. logged out): start again under the covers.
    if (target < 0.02 && s.done > 0.5) return reset(false);
    // Making the bed: animated straight to the made shape, no cloth simulation needed.
    const how = input.current.making;
    if (how?.spread) {
      if (!tidy.current) {
        tidy.current = { from: s.cloth.pos.slice(), shape: new Float32Array(s.cloth.pos.length), spread: 0, tuck: [0, 0, 0, 0] };
        s.awake = false;
      }
      const t = tidy.current;
      const dt = Math.min(delta, 0.05);
      let moved = false;
      if (t.spread < 1) {
        t.spread = Math.min(1, t.spread + dt / SPREAD_TIME);
        moved = true;
      }
      for (let c = 0; c < 4; c++) {
        const want = how.tucked[c] && t.spread >= 1 ? 1 : 0;
        if (t.tuck[c] !== want) {
          t.tuck[c] = want > t.tuck[c] ? Math.min(1, t.tuck[c] + dt / TUCK_TIME) : Math.max(0, t.tuck[c] - dt / TUCK_TIME);
          moved = true;
        }
      }
      if (moved) {
        makingShape(t.shape, t.from, t.spread, t.tuck);
        show(t.shape);
      }
      return;
    }
    const wasAwake = s.awake;
    advance(s, target, under, Math.min(delta, 0.05));
    if (wasAwake || s.awake) show(s.cloth);
  });

  return (
    <mesh ref={mesh} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial map={quilt} roughness={0.92} side={THREE.DoubleSide} shadowSide={THREE.BackSide} />
    </mesh>
  );
}
