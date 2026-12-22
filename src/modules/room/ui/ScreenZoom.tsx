"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useCameraFov } from "@/shared/three";
import { OVERVIEW_FOV } from "../config/room";
import * as THREE from "three";
import { useReducedMotion } from "@/shared/three";

/** Seconds: glide in front of the screen, then push into it (the HUD fades to black). */
export const SCREEN_ZOOM = { approach: 0.9, push: 0.5 } as const;

const screenPos = new THREE.Vector3();
const normal = new THREE.Vector3();
const inFront = new THREE.Vector3();
const goal = new THREE.Quaternion();
const look = new THREE.Matrix4();
const { smoothstep } = THREE.MathUtils;

/**
 * "Sitting down at the computer": the camera flies to face the monitor, then moves
 * into the screen. Navigation happens in the HUD once the fade is complete.
 */
export function ScreenZoom({ screen }: { screen: THREE.Object3D }) {
  const getThree = useThree((s) => s.get);
  useCameraFov(OVERVIEW_FOV);
  const reducedMotion = useReducedMotion();
  const start = useRef<{ position: THREE.Vector3; quaternion: THREE.Quaternion; time: number } | null>(null);

  useEffect(() => {
    const { camera } = getThree();
    start.current = { position: camera.position.clone(), quaternion: camera.quaternion.clone(), time: -1 };
  }, [getThree, screen]);

  useFrame(({ camera, clock }) => {
    const from = start.current;
    if (!from || reducedMotion) return;
    if (from.time < 0) from.time = clock.elapsedTime;
    const t = clock.elapsedTime - from.time;

    screen.getWorldPosition(screenPos);
    normal.set(0, 0, 1).transformDirection(screen.matrixWorld);
    // Far enough back that the whole screen fills the view, then right up to the glass.
    const approach = smoothstep(t, 0, SCREEN_ZOOM.approach);
    const push = smoothstep(t, SCREEN_ZOOM.approach, SCREEN_ZOOM.approach + SCREEN_ZOOM.push);
    inFront.copy(screenPos).addScaledVector(normal, 0.55 - 0.5 * push);
    camera.position.lerpVectors(from.position, inFront, approach);
    goal.setFromRotationMatrix(look.lookAt(inFront, screenPos, camera.up));
    camera.quaternion.slerpQuaternions(from.quaternion, goal, approach);
  });

  return null;
}
