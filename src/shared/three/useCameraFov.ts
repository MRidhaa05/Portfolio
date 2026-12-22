"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { PerspectiveCamera } from "three";

/**
 * Whichever camera mode is mounted sets its own field of view (degrees). Modes never
 * "restore" the previous value on unmount: with several modes swapping in and out,
 * restoring could leave a stale zoom behind (e.g. walking around zoomed in).
 */
export function useCameraFov(fov: number) {
  const getThree = useThree((s) => s.get);
  useEffect(() => {
    const camera = getThree().camera as PerspectiveCamera;
    if (!camera.isPerspectiveCamera || camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }, [getThree, fov]);
}
