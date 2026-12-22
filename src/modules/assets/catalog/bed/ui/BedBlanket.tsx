"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { createCanvasTexture, useDisposable } from "@/shared/three";
import { Cloth, type ClothBox, type ClothCapsule } from "../lib/cloth";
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
      const x = s.from[k] + (0.45 - s.from[k]) * e;
      const y = s.from[k + 1] + (0.7 - s.from[k + 1]) * e + Math.sin(Math.PI * e) * 0.42;
      const z = s.from[k + 2] * (1 - 0.1 * e);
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
export function BedBlanket({ progress, bodies = [] }: { progress: number; bodies?: ClothCapsule[] }) {
  const mesh = useRef<THREE.Mesh>(null);
  const sim = useRef<Sim | null>(null);
  const input = useRef({ progress, bodies });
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
    input.current = { progress, bodies };
    if (sim.current) sim.current.awake = true;
  }, [progress, bodies]);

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
    layDuvet(start, up ? 1 : 0, 0.25);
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
