"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { chess } from "@/modules/assets";
import { useReducedMotion, type Vec3 } from "@/shared/three";
import { roomLayout } from "../../config/layout";
import { FLAT_HALF, fitView, flatArea } from "../../lib/chessView";
import { listenForTurns } from "../../lib/turnGestures";
import { SEAT, faceBoard, head } from "../../model/chessLook";

const EDGE = 0.24;
const square = (half: number, y: number): Vec3[] => [
  [-half, y, -half],
  [half, y, -half],
  [half, y, half],
  [-half, y, half],
];
/** Where your eyes are, what they rest on, and what has to be in view (board space, metres). */
const VIEWS: Record<"seat" | "flat", { eyes: Vec3; at: Vec3; inView: Vec3[] }> = {
  seat: { eyes: [...SEAT.eyes], at: [...SEAT.at], inView: [...square(EDGE, 0), [-0.12, 0.64, -0.5], [0.12, 0.64, -0.5]] },
  // Lines up exactly with the flat board that is drawn over it (FlatBoard.tsx).
  flat: { eyes: [0, 1.15, 0], at: [0, 0, 0], inView: square(FLAT_HALF, chess.SURFACE_Y) },
};
/** Leaning all the way in brings your eyes this much of the way to the board. */
const LEAN_IN = 0.5;
/** Seconds to sit down. */
const SIT_DOWN = 1.1;

const eye = new THREE.Vector3();
const matrix = new THREE.Matrix4();
const goal = new THREE.Quaternion();
const free = new THREE.Quaternion();
const euler = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);
const AWAY = new THREE.Vector3();

/**
 * The view from the visitor's chair: the board, and across it his face and hands. Drag
 * anywhere but on your own pieces to turn your head, all the way round, and scroll or
 * pinch to lean in (see model/chessLook.ts); double-click looks back at the board. The
 * picture is framed to fit whatever part of the screen the chess panel leaves free.
 */
export function ChessSeat() {
  const getThree = useThree((s) => s.get);
  const gl = useThree((s) => s.gl);
  const reduced = useReducedMotion();
  const view = chess.useChessStore((s) => s.view);
  const start = useRef<{ time: number; position: THREE.Vector3; quaternion: THREE.Quaternion; fov: number; x: number; y: number } | null>(null);
  const shift = useRef({ x: 0, y: 0 });

  const spots = useMemo(() => {
    const item = roomLayout.find((i) => i.id === "chess")!;
    const place = new THREE.Matrix4().makeRotationY(item.rotation?.[1] ?? 0).setPosition(...item.position);
    const world = (v: Vec3) => new THREE.Vector3(...v).applyMatrix4(place);
    // "Up" on the screen when looking straight down: towards him.
    AWAY.set(0, 0, -1).transformDirection(place);
    return { eye: world(VIEWS[view].eyes), at: world(VIEWS[view].at), points: VIEWS[view].inView.map(world), up: view === "flat" ? AWAY.clone() : UP };
  }, [view]);

  useEffect(() => {
    const camera = getThree().camera as THREE.PerspectiveCamera;
    start.current = { time: -1, position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov, ...shift.current };
  }, [getThree, spots]);

  useEffect(() => {
    // You need the mouse here (walking around captures it).
    if (document.pointerLockElement) document.exitPointerLock();
    const dom = gl.domElement;
    const stop = listenForTurns(dom, () => !chess.useChessStore.getState().dragging);
    dom.addEventListener("dblclick", faceBoard);
    return () => {
      stop();
      faceBoard();
      dom.removeEventListener("dblclick", faceBoard);
      (getThree().camera as THREE.PerspectiveCamera).clearViewOffset();
    };
  }, [gl, getThree]);

  useFrame(({ camera: any, clock, size: { width, height } }, delta) => {
    const camera = any as THREE.PerspectiveCamera;
    const from = start.current;
    if (!from) return;
    if (from.time < 0) from.time = clock.elapsedTime;
    const blend = reduced ? 1 : THREE.MathUtils.smootherstep((clock.elapsedTime - from.time) / SIT_DOWN, 0, 1);

    eye.copy(spots.eye);
    goal.setFromRotationMatrix(matrix.lookAt(eye, spots.at, spots.up));
    const fit = fitView(spots.points, eye, goal, width, height, view === "flat" ? flatArea(width, height) : undefined);

    const dt = Math.min(delta, 0.05);
    const ease = (now: number, to: number) => (reduced ? to : THREE.MathUtils.damp(now, to, 12, dt));
    head.nowYaw = ease(head.nowYaw, head.yaw);
    head.nowPitch = ease(head.nowPitch, head.pitch);
    head.nowLean = ease(head.nowLean, head.lean);
    if (view === "seat") {
      goal.premultiply(free.setFromAxisAngle(UP, head.nowYaw)).multiply(free.setFromEuler(euler.set(head.nowPitch, 0, 0)));
      eye.lerp(spots.at, head.nowLean * LEAN_IN);
    }

    camera.position.lerpVectors(from.position, eye, blend);
    camera.quaternion.slerpQuaternions(from.quaternion, goal, blend);
    camera.fov = THREE.MathUtils.lerp(from.fov, fit.fov, blend);
    shift.current = { x: THREE.MathUtils.lerp(from.x, fit.x, blend), y: THREE.MathUtils.lerp(from.y, fit.y, blend) };
    camera.setViewOffset(width, height, shift.current.x, shift.current.y, width, height);
  });

  return null;
}
