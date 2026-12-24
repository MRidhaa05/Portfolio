"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { AVATAR, Avatar, type AvatarHands, type AvatarMotion } from "@/modules/avatar";
import { PLAYER } from "../config/player";
import type { PlayerBody } from "../model/types";

export type AvatarUpdate = (camera: THREE.Camera, body: PlayerBody) => void;

const euler = new THREE.Euler(0, 0, 0, "YXZ");
const forward = new THREE.Vector3();

/**
 * Your anime body in first person: the VRM avatar stands under the camera,
 * faces where you look, walks with you and leans so your hands stay in view.
 * Driven by the controller through `updateRef`, so it moves in the same frame
 * as the camera (no lag).
 */
export function FirstPersonAvatar({ updateRef, hands }: { updateRef: RefObject<AvatarUpdate | null>; hands?: AvatarHands }) {
  const root = useRef<THREE.Group>(null);
  const motion = useRef<AvatarMotion>({ walkPhase: 0, stride: 0, pitch: 0, grounded: true });

  const lookDownOffset = useRef(0);

  useEffect(() => {
    updateRef.current = (camera, body) => {
      // Heading from the yaw angle (stable even when looking straight down).
      euler.setFromQuaternion(camera.quaternion);
      const yaw = euler.y;
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));

      // Looking down moves the body back under you (smoothly), so the camera never ends up inside your chest.
      const lookDown = Math.min(1, Math.max(0, (-euler.x - 0.5) / 0.8));
      lookDownOffset.current += (lookDown - lookDownOffset.current) * 0.25;
      // Crouching tips your head forward, so the body sits a little further back too.
      const back = AVATAR.firstPersonBackOffset + AVATAR.firstPersonLookDownOffset * lookDownOffset.current + 0.12 * body.crouch;

      const group = root.current;
      if (group) {
        group.position.set(body.position.x - forward.x * back, body.position.y, body.position.z - forward.z * back);
        group.rotation.y = yaw + Math.PI; // the avatar faces +Z, the camera looks down -Z
      }
      const speed = Math.hypot(body.velocity.x, body.velocity.z);
      const m = motion.current;
      m.walkPhase = body.bobPhase;
      m.stride = body.grounded ? Math.min(1, speed / PLAYER.runSpeed) : 0.2;
      m.pitch = euler.x;
      m.grounded = body.grounded;
      m.crouch = body.crouch;
      m.velocity = body.velocity;
    };
    return () => {
      updateRef.current = null;
    };
  }, [updateRef]);

  return (
    <group ref={root}>
      <Avatar view="firstPerson" motion={motion} hands={hands} />
    </group>
  );
}
