"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { strideLength, type AvatarHands } from "@/modules/avatar";
import { useCameraFov, useReducedMotion } from "@/shared/three";
import { PLAYER } from "../config/player";
import { clampToBounds, groundHeightAt, resolveHorizontal } from "../lib/collision";
import { isHeld, useKeyboard } from "../lib/useKeyboard";
import { usePlayerStore } from "../model/player.store";
import type { Bounds, Collider, Interactable, PlayerBody, PlayerSpawn } from "../model/types";
import { FirstPersonAvatar, type AvatarUpdate } from "./FirstPersonAvatar";

export interface FirstPersonControllerProps {
  spawn: PlayerSpawn;
  bounds: Bounds;
  colliders: Collider[];
  /** Things the player can press E on when looking roughly at them. */
  interactables?: Interactable[];
  onInteract?: (interactId: string) => void;
  /** Walking and running speed multiplier. Default 1. */
  speed?: number;
  /** Reach things from this much further away (metres). Default 0. */
  extraReach?: number;
  /** Show your avatar's body under the camera (needs public/models/avatar.vrm). Default true. */
  avatar?: boolean;
  /** Where your avatar's hands hold something it carries (world space; mutate it as you move). */
  hands?: AvatarHands;
}

const { damp } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0);
const AIM_TOLERANCE = Math.cos(THREE.MathUtils.degToRad(30));
const MAX_STEP = 1 / 60; // physics sub-step: keeps collisions solid even at low frame rates
const MAX_FRAME = 0.1; // ignore longer hitches (e.g. switching browser tabs)

// Reused every frame to avoid garbage collection (there is only ever one player).
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const wish = new THREE.Vector3();
const toTarget = new THREE.Vector3();
const look = new THREE.Euler(0, 0, 0, "YXZ");
/** Stop a hair short of straight up/down: at exactly ±90° the heading is undefined and the body would spin. */
const PITCH_LIMIT = 0.12;

/**
 * Picks the nearby interactable closest to the centre of the view. More
 * forgiving than an exact raycast, so small objects are easy to target.
 */
function findTarget(camera: THREE.Camera, interactables: Interactable[], extraReach: number) {
  camera.getWorldDirection(forward);
  let best: Interactable | null = null;
  let bestAim = AIM_TOLERANCE;
  for (const item of interactables) {
    toTarget.set(...item.position).sub(camera.position);
    if (Math.hypot(toTarget.x, toTarget.z) > (item.range ?? PLAYER.interactDistance) + extraReach) continue;
    // Things you can use win over plain decoration when both are near the crosshair.
    const aim = forward.dot(toTarget.normalize()) + (item.usable ? 0.015 : 0);
    if (aim > bestAim) {
      bestAim = aim;
      best = item;
    }
  }
  return best;
}

/**
 * First-person movement: mouse-look (pointer lock), WASD / arrows to walk,
 * Shift to run, Space to jump, E to interact. Simple circle-vs-box physics
 * with sub-stepping. Mouse-look uses three.js's own PointerLockControls.
 * Knows nothing about the room — it only receives colliders and bounds.
 */
export function FirstPersonController({
  spawn,
  bounds,
  colliders,
  interactables = [],
  onInteract,
  avatar = true,
  speed: speedFactor = 1,
  extraReach = 0,
  hands,
}: FirstPersonControllerProps) {
  useCameraFov(PLAYER.fov);
  const getThree = useThree((s) => s.get);
  const locked = usePlayerStore((s) => s.locked);
  const keys = useKeyboard(locked);
  const reducedMotion = useReducedMotion();

  const avatarUpdate = useRef<AvatarUpdate | null>(null);
  const body = useRef<PlayerBody & { aimTimer: number; target: Interactable | null }>({
    position: { x: spawn.position[0], y: spawn.position[1], z: spawn.position[2] },
    velocity: new THREE.Vector3(),
    grounded: true,
    bobPhase: 0,
    bobAmount: 0,
    crouch: 0,
    aimTimer: 0,
    target: null,
  });

  // Pointer-lock mouse look + camera setup / teardown.
  useEffect(() => {
    const { setLocked, setPrompt } = usePlayerStore.getState();
    const { gl } = getThree();
    const camera = getThree().camera as THREE.PerspectiveCamera;
    const controls = new PointerLockControls(camera, gl.domElement);
    controls.minPolarAngle = PITCH_LIMIT;
    controls.maxPolarAngle = Math.PI - PITCH_LIMIT;
    const onLock = () => setLocked(true);
    const onUnlock = () => setLocked(false);
    controls.addEventListener("lock", onLock);
    controls.addEventListener("unlock", onUnlock);
    // Same as controls.lock(), but a refused request (e.g. too soon after leaving the lock) is ignored quietly.
    const requestLock = () => {
      try {
        const request = gl.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
        request?.catch?.(() => {});
      } catch {
        // Older browsers throw instead; the start screen stays up and a click tries again.
      }
    };
    usePlayerStore.setState({ requestLock });

    camera.position.set(spawn.position[0], spawn.position[1] + PLAYER.eyeHeight, spawn.position[2]);
    camera.lookAt(...spawn.lookAt);

    return () => {
      controls.removeEventListener("lock", onLock);
      controls.removeEventListener("unlock", onUnlock);
      if (controls.isLocked) controls.unlock();
      controls.dispose();
      usePlayerStore.setState({ requestLock: () => {} });
      setLocked(false);
      setPrompt(null);
    };
  }, [getThree, spawn]);

  // "E" to interact with whatever is under the crosshair.
  useEffect(() => {
    if (!locked || !onInteract) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = body.current.target;
      if (event.code === "KeyE" && target?.usable) onInteract(target.id);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [locked, onInteract]);

  useFrame(({ camera }, frameDelta) => {
    if (!usePlayerStore.getState().locked) {
      avatarUpdate.current?.(camera, body.current);
      return;
    }
    const frame = Math.min(frameDelta, MAX_FRAME);
    const steps = Math.max(1, Math.ceil(frame / MAX_STEP));
    const dt = frame / steps;
    const b = body.current;
    const held = keys.current;

    // 1. Input → desired horizontal velocity, relative to where the camera looks.
    const forwardInput = Number(isHeld(held, "KeyW", "ArrowUp")) - Number(isHeld(held, "KeyS", "ArrowDown"));
    const strafeInput = Number(isHeld(held, "KeyD", "ArrowRight")) - Number(isHeld(held, "KeyA", "ArrowLeft"));
    // Hold C to crouch (not Ctrl: Ctrl+W would close the tab). No running while crouched.
    const crouching = isHeld(held, "KeyC");
    const running = !crouching && isHeld(held, "ShiftLeft", "ShiftRight");
    const speed = (crouching ? PLAYER.crouchSpeed : running ? PLAYER.runSpeed : PLAYER.walkSpeed) * speedFactor;
    b.crouch = damp(b.crouch, crouching ? 1 : 0, 7, frame);

    // Heading comes from the yaw angle, not the view direction, so looking straight down never makes it jitter.
    look.setFromQuaternion(camera.quaternion);
    forward.set(-Math.sin(look.y), 0, -Math.cos(look.y));
    right.crossVectors(forward, UP);
    wish.set(0, 0, 0).addScaledVector(forward, forwardInput).addScaledVector(right, strafeInput);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);

    const p = b.position;
    for (let i = 0; i < steps; i++) {
      const accel = b.grounded ? PLAYER.groundAcceleration : PLAYER.airAcceleration;
      b.velocity.x = damp(b.velocity.x, wish.x, accel, dt);
      b.velocity.z = damp(b.velocity.z, wish.z, accel, dt);

      // 2. Jump + gravity.
      if (b.grounded && !crouching && isHeld(held, "Space")) {
        b.velocity.y = PLAYER.jumpSpeed;
        b.grounded = false;
      }
      b.velocity.y -= PLAYER.gravity * dt;

      // 3. Integrate, then resolve collisions.
      p.x += b.velocity.x * dt;
      p.z += b.velocity.z * dt;
      resolveHorizontal(p, PLAYER.radius, colliders, PLAYER.stepHeight);
      clampToBounds(p, PLAYER.radius, bounds);

      p.y += b.velocity.y * dt;
      const ground = groundHeightAt(p, PLAYER.radius, colliders, PLAYER.stepHeight);
      if (p.y <= ground) {
        p.y = ground;
        b.velocity.y = 0;
        b.grounded = true;
      } else {
        b.grounded = p.y - ground < 0.001;
      }
    }

    // 4. Camera + subtle head bob while walking on the ground.
    const horizontalSpeed = Math.hypot(b.velocity.x, b.velocity.z);
    const moving = b.grounded && horizontalSpeed > 0.3 && !reducedMotion;
    const bobTarget = moving ? (running ? PLAYER.headBob.run : PLAYER.headBob.walk) : 0;
    b.bobAmount = damp(b.bobAmount, bobTarget, 8, frame);
    // Two bobs per stride (the head is highest mid-step), in step with your avatar's legs.
    b.bobPhase += (frame * horizontalSpeed * 4 * Math.PI) / strideLength(horizontalSpeed);
    const bob = Math.sin(b.bobPhase) * b.bobAmount;
    const eyeHeight = PLAYER.eyeHeight + (PLAYER.crouchEyeHeight - PLAYER.eyeHeight) * b.crouch;
    camera.position.set(p.x, p.y + eyeHeight + bob, p.z);

    // 5. What are we looking at? (checked ~8 times a second)
    b.aimTimer -= frame;
    if (b.aimTimer <= 0) {
      b.aimTimer = 0.12;
      b.target = findTarget(camera, interactables, extraReach);
      usePlayerStore.getState().setPrompt(b.target);
    }

    // 6. Hands and body follow in the same frame as the camera.
    avatarUpdate.current?.(camera, b);
  });

  return avatar ? <FirstPersonAvatar updateRef={avatarUpdate} hands={hands} /> : null;
}
