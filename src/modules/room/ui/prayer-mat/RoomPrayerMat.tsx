"use client";

import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { FOLDED, matDesign, PRAYER_MAT, PrayerMat } from "@/modules/assets";
import { isTap, useHoverCursor, useReducedMotion } from "@/shared/three";
import { MAT_HOME, MAT_TIME } from "../../config/prayerMat";
import { useMatDesignStore } from "../../model/matDesign.store";
import { matMotion } from "../../model/matMotion";
import { usePrayerMatStore } from "../../model/prayerMat.store";
import { useRoomStore } from "../../model/room.store";

const { clamp } = THREE.MathUtils;
const smooth = (t: number) => t * t * (3 - 2 * t);
const UP = new THREE.Vector3(0, 1, 0);
const goal = new THREE.Vector3();
const goalTurn = new THREE.Quaternion();
const middle: [number, number, number] = [-FOLDED.centre[0], 0, -FOLDED.centre[2]];

/**
 * The prayer mat, wherever it is: on its shelf, on the floor, or in your hands. It moves
 * between them folded, and opens and folds up on the floor. While you walk around,
 * `PrayerMatCarry` says where your hands are.
 */
export function RoomPrayerMat() {
  const group = useRef<THREE.Group>(null);
  const open = useRef(0);
  const reduced = useReducedMotion();
  const walking = useRoomStore((s) => s.mode === "firstPerson");
  const looking = useRoomStore((s) => s.mode === "overview" && s.focusedId === null);
  const design = useMatDesignStore((s) => s.design);
  const { hovered, handlers } = useHoverCursor(looking);

  useEffect(() => {
    if (!walking) usePrayerMatStore.getState().letGo();
  }, [walking]);

  // Moves the mat one step. While you walk it runs after the camera has moved (see
  // PrayerMatCarry), so the mat doesn't trail behind your hands.
  useEffect(() => {
    let phase = usePrayerMatStore.getState().phase;
    let t = 1;
    const from = new THREE.Vector3();
    const fromTurn = new THREE.Quaternion();
    matMotion.step = (delta) => {
      const g = group.current;
      if (!g) return;
      const store = usePrayerMatStore.getState();
      const dt = Math.min(delta, 0.05) * (reduced ? 4 : 1);
      if (store.phase !== phase) {
        // Folding up starts where it lies.
        if (store.phase !== "folding" && phase !== "folding") t = 0;
        if (store.phase === "carried") t = 0;
        phase = store.phase;
        from.copy(g.position);
        fromTurn.copy(g.quaternion);
      }
      t = Math.min(1, t + dt / MAT_TIME.move);

      if (phase === "carried") {
        goal.copy(matMotion.held.position);
        goalTurn.copy(matMotion.held.quaternion);
      } else if (store.spot && (phase === "laid" || phase === "folding")) {
        const { x, y, z, yaw } = store.spot;
        goalTurn.setFromAxisAngle(UP, yaw);
        goal.set(...FOLDED.centre).applyQuaternion(goalTurn);
        goal.x += x;
        goal.y += y;
        goal.z += z;
      } else {
        goal.set(...MAT_HOME.position);
        goalTurn.setFromAxisAngle(UP, MAT_HOME.yaw);
      }
      const k = smooth(t);
      g.position.lerpVectors(from, goal, k);
      g.quaternion.slerpQuaternions(fromTurn, goalTurn, k);

      if (phase === "laid" && t === 1) open.current = clamp(open.current + dt / MAT_TIME.open, 0, 1);
      else if (phase === "folding") {
        open.current = clamp(open.current - dt / MAT_TIME.fold, 0, 1);
        if (open.current === 0) store.folded();
      }
    };
    return () => {
      matMotion.step = () => {};
    };
  }, [reduced]);

  useFrame((_, delta) => {
    if (useRoomStore.getState().mode !== "firstPerson") matMotion.step(delta);
  });

  const changeDesign = (event: ThreeEvent<MouseEvent>) => {
    if (!looking || !isTap(event)) return;
    event.stopPropagation();
    useMatDesignStore.getState().next();
  };

  return (
    <group ref={group} name="prayer-mat" onClick={changeDesign} {...handlers}>
      <group position={middle}>
        <PrayerMat open={open} design={design} />
      </group>
      {hovered && looking && (
        <Html position={[0, FOLDED.height + 0.1, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div className="rounded-xl bg-neutral-900/85 px-3 py-1.5 text-center text-xs font-semibold whitespace-nowrap text-white shadow-lg">
            Prayer mat: {matDesign(design).name}
            <p className="text-[11px] font-normal text-white/80">Click to change the design</p>
          </div>
        </Html>
      )}
    </group>
  );
}

/** Where the mat would go: its outline with the arch at the head. */
export function createOutline() {
  const { width, length } = PRAYER_MAT;
  const w = width / 2;
  const l = length / 2;
  const shape = new THREE.Shape([new THREE.Vector2(-w, -l), new THREE.Vector2(w, -l), new THREE.Vector2(w, l), new THREE.Vector2(-w, l)]);
  const arch = new THREE.Path();
  const [aw, foot, spring, top] = [w - 0.07, -l + 0.07, l * 0.35, l - 0.09];
  arch.moveTo(-aw, foot);
  arch.lineTo(-aw, spring);
  arch.quadraticCurveTo(-aw * 0.8, top - 0.08, 0, top);
  arch.quadraticCurveTo(aw * 0.8, top - 0.08, aw, spring);
  arch.lineTo(aw, foot);
  arch.closePath();
  shape.holes.push(arch);
  // Drawn upright (+Y = the head), then laid down: the head points to -Z.
  return new THREE.ShapeGeometry(shape, 10).rotateX(-Math.PI / 2);
}
