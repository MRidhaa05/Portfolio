"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";
import { chess, getAsset } from "@/modules/assets";
import { roomLayout } from "../config/layout";
import { ROOM } from "../config/room";
import { getMeasured, useMeasuredVersion } from "../lib/bounds";
import { useBedStore } from "../model/bed.store";
import { useRoomStore } from "../model/room.store";

/** Overlaps smaller than this are just things resting on/against each other (metres). */
const TOLERANCE = 0.006;
/** Flat floor coverings (rug, mat, rubber tiles) may have furniture standing on them. */
const isFlat = (b: THREE.Box3) => b.max.y - b.min.y < 0.03 && b.min.y < 0.03;
/** Items that are meant to sit on or in another one. */
const NESTED = new Set(["chess|chess-table"]);

export interface LayoutProblem {
  a: string;
  b: string;
  depth: number;
  /** Where: the two overlapping boxes (world space, metres). */
  where?: [THREE.Box3, THREE.Box3];
}

function overlapDepth(a: THREE.Box3, b: THREE.Box3) {
  const x = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  const y = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  const z = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
  return Math.min(x, y, z);
}

/**
 * Development check: once every item's real shape has been measured, reports any
 * object that sits inside another one (or pokes through a wall or the floor) in the
 * browser console, and exposes the result as `window.__layoutCheck`. Not in production.
 */
export function LayoutCheck() {
  const version = useMeasuredVersion();
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    // For inspecting from the console (and for screenshot scripts).
    Object.assign(window, { __scene: scene, __camera: camera, __gl: gl, __room: useRoomStore, __bed: useBedStore, __chess: chess });
    const items = roomLayout.filter((item) => getMeasured(item.id)?.length);
    if (items.length < roomLayout.length) return; // still loading
    const problems: LayoutProblem[] = [];
    const half = ROOM.width / 2;
    for (let i = 0; i < items.length; i++) {
      const boxesA = getMeasured(items[i].id)!;
      // Through a wall or the floor
      for (const b of boxesA) {
        const out = Math.max(-half - b.min.x, b.max.x - half, -half - b.min.z, -0.002 - b.min.y);
        if (out > TOLERANCE) {
          problems.push({ a: items[i].id, b: "wall/floor", depth: out });
          break;
        }
      }
      for (let j = i + 1; j < items.length; j++) {
        const pair = `${items[i].id}|${items[j].id}`;
        if (NESTED.has(pair) || NESTED.has(`${items[j].id}|${items[i].id}`)) continue;
        if (getAsset(items[i].asset).solid === false && getAsset(items[j].asset).solid === false) continue;
        let worst = 0;
        let where: [THREE.Box3, THREE.Box3] | undefined;
        for (const a of boxesA) {
          if (isFlat(a)) continue;
          for (const b of getMeasured(items[j].id)!) {
            if (isFlat(b)) continue;
            const d = overlapDepth(a, b);
            if (d > worst) {
              worst = d;
              where = [a, b];
            }
          }
        }
        if (worst > TOLERANCE) problems.push({ a: items[i].id, b: items[j].id, depth: worst, where });
      }
    }
    const w = window as unknown as { __layoutCheck: LayoutProblem[]; __shapes: Record<string, THREE.Box3[]> };
    w.__layoutCheck = problems;
    w.__shapes = Object.fromEntries(items.map((item) => [item.id, getMeasured(item.id)!]));
    if (problems.length) {
      console.warn(
        `[layout] ${problems.length} object(s) inside another:\n` +
          problems.map((p) => `  ${p.a} ↔ ${p.b}: ${(p.depth * 100).toFixed(1)} cm`).join("\n"),
      );
    } else {
      console.info("[layout] OK — no object is inside another.");
    }
  }, [version, scene, camera, gl]);
  return null;
}
