"use client";

import { useProgress } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";
import { useRenderQuality } from "@/shared/three";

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
        // Compile the shader variant the frames will really use. With post effects on,
        // everything is drawn into the effect composer's linear buffer, not straight to
        // the (sRGB) screen — compiling for the screen built a second, unused program
        // for every material and still left the real ones to compile mid-frame.
        const previous = gl.outputColorSpace;
        if (useRenderQuality.getState().level > 0) gl.outputColorSpace = THREE.LinearSRGBColorSpace;
        const compiled = gl.compileAsync(scene, camera); // picks programs synchronously
        gl.outputColorSpace = previous;
        void compiled.catch(() => {});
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
