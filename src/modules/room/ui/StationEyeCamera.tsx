"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { AVATAR, AVATAR_EYES } from "@/modules/avatar";
import { useCameraFov } from "@/shared/three";
import { stationEyeView, type StationPlacement } from "../lib/station";
import { isGym } from "../lib/gymCamera";
import { dumbbellLiftRef } from "../model/dumbbell.store";
import { notebookFocus } from "../model/notebookPose";
import { useRoomStore } from "../model/room.store";

const eyes = new THREE.Vector3();
const head = new THREE.Vector3();
const look = new THREE.Vector3();
const goal = new THREE.Quaternion();
const euler = new THREE.Euler();

/** Vertical field of view through your eyes (degrees). */
const EYE_FOV = 58;
/** How far in front of the head bone the eyes are (metres). */
const EYE_FORWARD = 0.13;
/** How much of the head's movement (leaning in to reach) the camera follows. */
const HEAD_FOLLOW = 1;
/** Seconds to glide from wherever the camera was into your avatar's eyes. */
const BLEND_IN = 0.7;
/** Free look: radians per pixel of mouse movement, and how far you can turn your head. */
const LOOK_SPEED = 0.0035;
const LOOK_YAW = 1.75; // ~100° either way
const LOOK_UP = 0.9; // overall pitch limits (radians): up…
const LOOK_DOWN = 1.5; // …and down, nearly to your feet
/** While lifting, how much the view follows your hands (and the weights in them). */
const WATCH_HANDS = 0.85;
/**
 * Lifting view (dumbbells): a wider view aimed a little ahead of your hands, so the
 * weights by your sides and in front of you are in view. (The deadlift is always
 * watched in third person — see usesEyeView in lib/station.ts.)
 */
const LIFTS = {
  // Dumbbells: the eye stays out in front of the face (moving it back would put it inside
  // the shirt collar), and the wide view takes in the dumbbells by your hips.
  dumbbells: { fov: 86, ahead: 0.2, maxPitch: 1.4, back: -EYE_FORWARD - 0.08 },
} as const;
const hands = new THREE.Vector3();
/** How far you scroll out (pixels) before the camera leaves your eyes. */
const PULL_BACK = 40;

/**
 * First-person view while using an item (e.g. the computer after walking up to it):
 * the camera rides in your avatar's head, so when it leans in
 * you lean with it and see your own hands. It looks at the item (or, while
 * lifting, at your hands and the weights in them); move the mouse or drag to look around.
 */
export function StationEyeCamera({ station }: { station: StationPlacement }) {
  const getThree = useThree((s) => s.get);
  const start = useRef<{
    position: THREE.Vector3;
    quaternion: THREE.Quaternion;
    time: number;
    restOffset?: THREE.Vector3;
    look?: THREE.Vector3;
    liftBlend?: number;
  } | null>(null);

  useEffect(() => {
    const { camera } = getThree();
    start.current = { position: camera.position.clone(), quaternion: camera.quaternion.clone(), time: -1 };
  }, [getThree, station]);

  // Free look: move the mouse (pointer locked) or drag to turn your head while you use
  // the item — e.g. look down at the dumbbells in your hands, or around the room mid-set.
  const gl = useThree((s) => s.gl);
  const lookOffset = useRef({ yaw: 0, pitch: 0 });
  useEffect(() => {
    lookOffset.current = { yaw: 0, pitch: 0 };
    const dom = gl.domElement;
    const onMove = (e: PointerEvent) => {
      if (document.pointerLockElement !== dom && !(e.buttons & 3)) return;
      const o = lookOffset.current;
      o.yaw = THREE.MathUtils.clamp(o.yaw - e.movementX * LOOK_SPEED, -LOOK_YAW, LOOK_YAW);
      o.pitch = THREE.MathUtils.clamp(o.pitch - e.movementY * LOOK_SPEED, -LOOK_DOWN * 2, LOOK_UP * 2);
    };
    // Double-click looks back at the item.
    const onReset = () => (lookOffset.current = { yaw: 0, pitch: 0 });
    window.addEventListener("pointermove", onMove);
    dom.addEventListener("dblclick", onReset);
    return () => {
      window.removeEventListener("pointermove", onMove);
      dom.removeEventListener("dblclick", onReset);
    };
  }, [gl, station]);

  // In the gym, scrolling out pulls the camera back to watch from behind (CameraRig takes over).
  useEffect(() => {
    if (!isGym(useRoomStore.getState().focusedId)) return;
    const dom = gl.domElement;
    let out = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      out = Math.max(0, out + e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 5 : 1));
      if (out < PULL_BACK) return;
      if (document.pointerLockElement) document.exitPointerLock(); // the mouse now drags the camera round
      useRoomStore.getState().pullBack(true);
    };
    dom.addEventListener("wheel", onWheel, { passive: false });
    return () => dom.removeEventListener("wheel", onWheel);
  }, [gl, station]);

  // A first-person field of view (wider than the overview's), so things at arm's
  // length — a monitor, a chess board — fit in view like they would for your eyes.
  useCameraFov(EYE_FOV);

  useFrame(({ camera, scene, clock }, delta) => {
    const from = start.current;
    if (!from) return;
    if (from.time < 0) from.time = clock.elapsedTime;

    const lift = dumbbellLiftRef.current;
    const lifting = !!lift && lift.hands.left[1] > 0.05;
    const LIFT = LIFTS.dumbbells;
    const forwardX = Math.sin(station.facing);
    const forwardZ = Math.cos(station.facing);
    // Ease the lifting view in and out.
    from.liftBlend = THREE.MathUtils.damp(from.liftBlend ?? 0, lifting ? 1 : 0, 4, delta);
    const lb = from.liftBlend;
    const fov = THREE.MathUtils.lerp(EYE_FOV, LIFT.fov, lb);
    if (Math.abs((camera as THREE.PerspectiveCamera).fov - fov) > 0.05) {
      (camera as THREE.PerspectiveCamera).fov = fov;
      camera.updateProjectionMatrix();
    }

    // Eye position: where your avatar's head is, followed part of the way (the full
    // lean over the board is a bit much on a screen). Before the model loads: standing height.
    const rest = stationEyeView(station, AVATAR.eyeHeight).camera;
    eyes.set(...rest);
    const marker = scene.getObjectByName(AVATAR_EYES);
    if (marker) {
      marker.getWorldPosition(head);
      // The eyes sit in front of the head bone; a little extra keeps the collar and
      // shoulders out of the shot, as in a game's first-person camera.
      head.x += Math.sin(station.facing) * EYE_FORWARD;
      head.z += Math.cos(station.facing) * EYE_FORWARD;
      head.y += 0.02;
      if (!from.restOffset) from.restOffset = head.clone().sub(eyes); // model's own eye height vs. the default
      eyes.add(head.sub(eyes).sub(from.restOffset).multiplyScalar(HEAD_FOLLOW)).add(from.restOffset);
    }
    // Lifting: the eye moves back from in front of the face to (or just behind) the middle
    // of the head, so looking down you see your arms and the weights below you instead of
    // the floor out in front.
    const back = (EYE_FORWARD + LIFT.back) * lb;
    eyes.x -= forwardX * back;
    eyes.z -= forwardZ * back;

    // Look at the item (or the notebook in his hands).
    look.set(station.focus[0], station.focus[1] + 0.02, station.focus[2]);
    if (notebookFocus.current) look.copy(notebookFocus.current);
    // Lifting dumbbells: watch your hands (a little ahead of them, so dumbbells
    // hanging by your sides are in view too), so you see yourself holding the weights.
    if (lift && lifting) {
      hands.set(...(lift.hands.left as [number, number, number])).add(look.set(...(lift.hands.right as [number, number, number]))).multiplyScalar(0.5);
      hands.x += forwardX * LIFT.ahead;
      hands.z += forwardZ * LIFT.ahead;
      look.set(station.focus[0], station.focus[1] + 0.02, station.focus[2]).lerp(hands, WATCH_HANDS * lb);
    }
    const k = 1 - Math.exp(-5 * delta);
    if (!from.look) from.look = look.clone();
    from.look.lerp(look, k);

    // Always facing the item, only tilting down (never past straight down, so the view
    // can't flip when you lean right over the board).
    const ahead = (from.look.x - eyes.x) * forwardX + (from.look.z - eyes.z) * forwardZ;
    const below = eyes.y - from.look.y;
    const pitch = Math.min(Math.atan2(below, Math.max(ahead, 0.02)), THREE.MathUtils.lerp(1.45, LIFT.maxPitch, lb));
    const offset = lookOffset.current;
    const tilt = THREE.MathUtils.clamp(-pitch + offset.pitch, -LOOK_DOWN, LOOK_UP);
    goal.setFromEuler(euler.set(tilt, station.facing + Math.PI + offset.yaw, 0, "YXZ"));

    const blend = THREE.MathUtils.smoothstep((clock.elapsedTime - from.time) / BLEND_IN, 0, 1);
    camera.position.lerpVectors(from.position, eyes, blend);
    camera.quaternion.slerpQuaternions(from.quaternion, goal, blend);
  });

  return null;
}
