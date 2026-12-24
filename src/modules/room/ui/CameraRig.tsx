"use client";

import { CameraControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useCameraFov, useReducedMotion } from "@/shared/three";
import { CAMERA_LIMITS, OVERVIEW, OVERVIEW_FOV, type CameraLimits } from "../config/room";
import { roomLayout } from "../config/layout";
import { BACK_TO_EYES, behindView, gymMaxDistance, isGym, lowestAt, roomAlong, widerFov } from "../lib/gymCamera";
import { stationOf } from "../lib/station";
import { resolveItemViewpoint } from "../lib/viewpoint";
import { useRoomStore } from "../model/room.store";

/** Used during camera flights so limits never fight the animation. */
const LOOSE: CameraLimits = { ...CAMERA_LIMITS.focus, minDistance: 0.1, maxDistance: 20, minPolarAngle: 0, maxPolarAngle: Math.PI };

function applyLimits(controls: CameraControls, limits: CameraLimits) {
  Object.assign(controls, limits);
}

const target = new THREE.Vector3();
const outward = new THREE.Vector3();

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Moves the camera back inside its orbit limits (no animation). */
function clampToLimits(controls: CameraControls, limits: CameraLimits) {
  controls.normalizeRotations(); // azimuth back into -π…π after spinning round a close-up
  void controls.rotateTo(
    clamp(controls.azimuthAngle, limits.minAzimuthAngle, limits.maxAzimuthAngle),
    clamp(controls.polarAngle, limits.minPolarAngle, limits.maxPolarAngle),
    false,
  );
  void controls.dollyTo(clamp(controls.distance, limits.minDistance, limits.maxDistance), false);
}

/**
 * Owns the camera in overview mode. Watches `focusedId` and flies between the
 * overview and an item's close-up, relaxing orbit limits during the flight and
 * tightening them once it lands. Unmounted while the player walks around.
 */
export function CameraRig({ animateIn = false }: { animateIn?: boolean }) {
  const ref = useRef<CameraControls>(null);
  useCameraFov(OVERVIEW_FOV);
  const focusedId = useRoomStore((s) => s.focusedId);
  // Scrolled out of your own eyes at a gym station: watch from behind instead.
  const behind = useRoomStore((s) => s.focusView === "pulledBack");
  const getThree = useThree((s) => s.get);
  const reducedMotion = useReducedMotion();
  // On first page load we start in place; when handing over from first person we fly.
  const hasMounted = useRef(animateIn);

  // While the camera flies somewhere it ignores your mouse: dragging mid-flight used to
  // orbit it with the loose flight limits, e.g. underneath the floor, and it stayed there.
  const flying = useRef(false);
  const limitsRef = useRef<CameraLimits>(CAMERA_LIMITS.overview);

  useEffect(() => {
    const controls = ref.current;
    if (!controls) return;

    const item = roomLayout.find((i) => i.id === focusedId);
    const station = behind ? stationOf(focusedId) : null;
    const viewpoint = station ? behindView(station) : item ? resolveItemViewpoint(item) : OVERVIEW;
    // A close-up may be framed from further away than the default focus orbit allows
    // (a full-body shot at the dumbbell rack, a whole mirror): let the orbit reach at
    // least that far, or the camera gets clamped in close and crops the shot.
    const shotDistance = Math.hypot(...viewpoint.camera.map((c, i) => c - viewpoint.target[i]));
    // In the gym you can go much further out, to see the whole corner.
    const { camera, size } = getThree();
    const furthest = isGym(focusedId) ? gymMaxDistance(size.width / size.height) : CAMERA_LIMITS.focus.maxDistance;
    const limits = item
      ? { ...CAMERA_LIMITS.focus, maxDistance: Math.max(furthest, shotDistance + 0.3) }
      : CAMERA_LIMITS.overview;
    const animate = hasMounted.current && !reducedMotion;
    hasMounted.current = true;
    limitsRef.current = limits;

    let cancelled = false;
    flying.current = true;
    controls.enabled = false;
    applyLimits(controls, LOOSE);
    controls.smoothTime = station ? 0.3 : 0.6;
    if (station) {
      // Straight back from where your eyes were looking.
      camera.getWorldDirection(outward);
      target.copy(camera.position).add(outward);
      void controls.setLookAt(...camera.position.toArray(), ...target.toArray(), false);
    }
    const land = () => {
      if (cancelled || !flying.current) return;
      flying.current = false;
      applyLimits(controls, limits);
      clampToLimits(controls, limits);
      controls.smoothTime = 0.25;
      controls.enabled = true;
    };
    void controls.setLookAt(...viewpoint.camera, ...viewpoint.target, animate).then(land);
    // Safety net in case the flight never reports that it finished.
    const fallback = window.setTimeout(land, animate ? 2500 : 50);
    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
    };
  }, [focusedId, behind, getThree, reducedMotion]);

  // Belt and braces: outside a flight the camera can never leave its orbit limits
  // (so never below the floor), whatever happened before.
  useFrame(() => {
    const controls = ref.current;
    if (!controls || flying.current) return;
    const limits = limitsRef.current;
    if (
      controls.polarAngle > limits.maxPolarAngle + 0.01 ||
      controls.polarAngle < limits.minPolarAngle - 0.01 ||
      controls.distance > limits.maxDistance + 0.01
    ) {
      clampToLimits(controls, limits);
    }
  });

  // In the gym the zoom goes further than the walls allow. The camera stops at the wall, and the
  // view widens instead, so zooming out keeps showing more. (Between CameraControls, which places
  // the camera at -1, and everything that looks at where it is.)
  const held = useRef(0);
  useFrame(({ camera }, delta) => {
    const controls = ref.current;
    const id = useRoomStore.getState().focusedId;
    if (!controls) return;
    const inGym = isGym(id) && !flying.current;
    if (!inGym && held.current === 0) return;
    held.current = inGym ? 1 : Math.max(0, held.current - delta * 3);
    controls.getTarget(target, false);
    outward.copy(camera.position).sub(target);
    const wanted = outward.length();
    const allowed = Math.min(wanted, roomAlong(target, outward.normalize()));
    const actual = THREE.MathUtils.lerp(wanted, allowed, held.current);
    camera.position.copy(target).addScaledVector(outward, actual);
    const lowest = lowestAt(camera.position.x, camera.position.z);
    if (inGym && actual > 1 && camera.position.y < lowest) {
      camera.position.y = lowest;
      camera.lookAt(target);
    }
    const view = camera as THREE.PerspectiveCamera;
    view.fov = held.current === 0 ? OVERVIEW_FOV : widerFov(wanted, actual);
    view.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (inGym && behind && controls.distance < BACK_TO_EYES) useRoomStore.getState().pullBack(false);
  }, -0.5);

  return <CameraControls ref={ref} makeDefault dollySpeed={0.4} truckSpeed={0} draggingSmoothTime={0.12} />;
}
