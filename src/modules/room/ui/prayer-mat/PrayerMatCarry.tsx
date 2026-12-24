"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { FOLDED, PRAYER_MAT } from "@/modules/assets";
import { usePlayerStore } from "@/modules/player";
import { useDisposable } from "@/shared/three";
import { roomLayout } from "../../config/layout";
import { MAT_HELD, MAT_REACH, QIBLA, QIBLA_TOLERANCE, WINDOW_FACES } from "../../config/prayerMat";
import { FLOOR_BOUNDS } from "../../config/room";
import { getMeasured } from "../../lib/bounds";
import { floorForMat } from "../../lib/matSpace";
import { bearingToYaw, turnTo, yawToBearing } from "../../lib/qibla";
import { matMotion } from "../../model/matMotion";
import { matHands, matHeading, usePrayerMatStore } from "../../model/prayerMat.store";
import { createOutline } from "./RoomPrayerMat";

const { clamp, lerp } = THREE.MathUtils;
const look = new THREE.Euler(0, 0, 0, "YXZ");
const tilt = new THREE.Euler(0, 0, 0, "YXZ");
const point = new THREE.Vector3();
const qiblaYaw = bearingToYaw(QIBLA, WINDOW_FACES);
const COLOURS = { ready: "#4fd08a", no: "#e8a33d" } as const;

const SIDES = [
  ["left", -1],
  ["right", 1],
] as const;

function* allBoxes() {
  for (const item of roomLayout) yield* getMeasured(item.id) ?? [];
}

/**
 * Carrying the mat in first person: holds it in both hands in front of you, shows on the
 * floor where it would go, and lays it down on E once you face the qibla with room for it.
 * Mount it after the player's controller, so it runs once the camera has moved.
 */
export function PrayerMatCarry() {
  const carried = usePrayerMatStore((s) => s.phase === "carried");
  const outline = useDisposable(createOutline);
  const ghost = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(null);
  const spot = useRef({ x: 0, y: 0, z: 0, yaw: 0 });

  useEffect(
    () => () => {
      matHands.carrying = false;
    },
    [],
  );

  useEffect(() => {
    if (!carried) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const player = usePlayerStore.getState();
      // (With something under the crosshair, E is about that.)
      if (event.code !== "KeyE" || event.repeat || !player.locked || player.prompt) return;
      usePrayerMatStore.getState().lay({ ...spot.current });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [carried]);

  useFrame(({ camera }, delta) => {
    look.setFromQuaternion(camera.quaternion);
    const yaw = look.y;
    const ahead = { x: -Math.sin(yaw), z: -Math.cos(yaw) };

    // --- In your hands: lower and closer as you look down, so you can see the floor ---
    const down = clamp(-look.x / 0.9, 0, 1);
    const { ahead: a, floor: f } = MAT_HELD;
    const forward = lerp(a.forward, f.forward, down);
    const { position, quaternion } = matMotion.held;
    position.set(camera.position.x + ahead.x * forward, camera.position.y - lerp(a.down, f.down, down), camera.position.z + ahead.z * forward);
    quaternion.setFromEuler(tilt.set(lerp(a.tilt, f.tilt, down), yaw, 0));
    matHands.carrying = usePrayerMatStore.getState().phase === "carried";
    for (const [side, sign] of SIDES) {
      // Wrists at its near corners, hands flat underneath.
      point.set(sign * (FOLDED.width / 2 + 0.02), -0.06, FOLDED.length / 2 - 0.04).applyQuaternion(quaternion).add(position).toArray(matHands[side]);
      point.set(-sign * 0.55, 0, -0.83).applyQuaternion(quaternion).toArray(matHands.aims[side].fingers);
      point.set(0, 1, 0).applyQuaternion(quaternion).toArray(matHands.aims[side].palm);
    }
    matMotion.step(delta);

    // --- Where it would go --------------------------------------------------------------
    if (!matHands.carrying) return;
    const heading = yawToBearing(yaw, WINDOW_FACES);
    matHeading.current = heading;
    const turn = turnTo(heading, QIBLA);
    const facing = Math.abs(turn) <= QIBLA_TOLERANCE;
    const reach = look.x < -0.1 ? camera.position.y / Math.tan(-look.x) : Infinity;
    const distance = clamp(reach, MAT_REACH.min, MAT_REACH.max);
    const s = spot.current;
    s.x = camera.position.x + ahead.x * distance;
    s.z = camera.position.z + ahead.z * distance;
    s.yaw = facing ? qiblaYaw : yaw;
    const floor = floorForMat({ ...s, width: PRAYER_MAT.width, length: PRAYER_MAT.length + PRAYER_MAT.fringe * 2 }, allBoxes(), FLOOR_BOUNDS);
    s.y = (floor ?? 0) + 0.001;
    usePrayerMatStore.getState().setGuide({ turn: Math.round(turn), facing, clear: floor !== null });

    const g = ghost.current;
    if (g) {
      g.position.set(s.x, s.y + 0.012, s.z);
      g.rotation.y = s.yaw;
      g.material.color.set(facing && floor !== null ? COLOURS.ready : COLOURS.no);
    }
  });

  return carried ? (
    <mesh ref={ghost} geometry={outline} raycast={() => null}>
      <meshBasicMaterial transparent opacity={0.85} depthWrite={false} />
    </mesh>
  ) : null;
}
