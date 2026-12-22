"use client";

import { useProgress } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";

/**
 * Prepares everything for the GPU as soon as loading finishes (and again after any
 * later load): compiles every material's shaders — in the background where the
 * browser supports it — and uploads every texture, including things that are off
 * screen or hidden. Without this the GPU does that work the first time something
 * comes into view (turning the camera, opening a close-up), which shows up as a
 * short freeze.
 */
export function SceneWarmUp() {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    let frame = 0;
    const warmUp = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const textures = new Set<THREE.Texture>();
        scene.traverse((node) => {
          const material = (node as THREE.Mesh).material;
          for (const m of Array.isArray(material) ? material : material ? [material] : []) {
            for (const value of Object.values(m)) if (value instanceof THREE.Texture) textures.add(value);
          }
        });
        for (const texture of textures) gl.initTexture(texture);
        void gl.compileAsync(scene, camera).catch(() => gl.compile(scene, camera));
      });
    };
    if (!useProgress.getState().active) warmUp();
    // Listen outside React rendering: loads start while other components render, and a
    // React state update then would trigger React's "cannot update while rendering" warning.
    const unsubscribe = useProgress.subscribe((state, previous) => {
      if (previous.active && !state.active) warmUp();
    });
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
    };
  }, [gl, scene, camera]);

  return null;
}
