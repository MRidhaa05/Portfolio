"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";
import { useCameraFov } from "@/shared/three";
import { Avatar, AVATAR, AVATAR_EYES, type AvatarPosture } from "@/modules/avatar";
import { WAKE } from "../config/wake";
import { bedPose } from "../lib/wake";
import { useRoomStore } from "../model/room.store";

const EYE_FOV = 58;
const EYE_FORWARD = 0.12;
const position = new THREE.Vector3();
const quaternion = new THREE.Quaternion();
const eyes = new THREE.Vector3();
const forward = new THREE.Vector3();
const goal = new THREE.Quaternion();
const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const tilt = new THREE.Quaternion();
const roll = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);

const phase = (t: number, [from, to]: readonly [number, number]) => THREE.MathUtils.clamp((t - from) / (to - from), 0, 1);

/** How far you look down your body (radians) at each moment of the intro. */
function lookDown(t: number) {
  const s = THREE.MathUtils.smoothstep;
  return 0.2 + 0.55 * s(t, 4.2, 5.0) - 0.3 * s(t, 6.0, 7.2) - 0.1 * s(t, 7.6, 9.0);
}

/**
 * The wake-up intro, through your own eyes: lying in bed (the overlay does the
 * blinking), throwing the duvet off, sitting up and swinging round to the edge.
 * Then the overlay asks you to get up.
 */
export function WakeUpSequence() {
  const body = useRef<THREE.Group>(null);
  const [posture, setPosture] = useState<AvatarPosture>("standing");

  useCameraFov(EYE_FOV);

  useFrame(({ camera, scene }, delta) => {
    const t = (performance.now() - useRoomStore.getState().wakeStart) / 1000;
    const sitUp = phase(t, WAKE.sitUp);
    bedPose(sitUp, phase(t, WAKE.swing), position, quaternion);
    if (body.current) {
      body.current.position.copy(position);
      body.current.quaternion.copy(quaternion);
    }
    if (sitUp > 0 && posture !== "seated") setPosture("seated");
    const b = Math.round(phase(t, WAKE.blanket) * 40) / 40;
    // The one duvet in the room follows this (BedCover reads it while waking).
    if (b !== useRoomStore.getState().blanket) useRoomStore.setState({ blanket: b });

    // Camera in your head (the head bone once the model has loaded).
    forward.copy(Z).applyQuaternion(quaternion);
    const marker = scene.getObjectByName(AVATAR_EYES);
    if (marker) marker.getWorldPosition(eyes);
    else eyes.set(0, AVATAR.eyeHeight, 0).applyQuaternion(quaternion).add(position);
    eyes.addScaledVector(forward, EYE_FORWARD);

    // Facing where your body faces, looking down it a bit; a groggy sway at first.
    const groggy = 1 - THREE.MathUtils.smoothstep(t, 3, 7);
    tilt.setFromAxisAngle(X, -lookDown(t) + Math.sin(t * 0.9) * 0.05 * groggy);
    roll.setFromAxisAngle(Z, Math.sin(t * 0.6 + 1) * 0.06 * groggy);
    goal.copy(quaternion).multiply(turn).multiply(tilt).multiply(roll);
    const k = 1 - Math.exp(-8 * delta);
    camera.position.lerp(eyes, t < 0.1 ? 1 : k);
    if (t < 0.1) camera.quaternion.copy(goal);
    else camera.quaternion.slerp(goal, k);
  });

  return (
    <>
      <group ref={body}>
        <Avatar view="firstPerson" posture={posture} barefoot />
      </group>
    </>
  );
}
