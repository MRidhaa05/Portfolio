"use client";

import { Environment, Lightformer } from "@react-three/drei";

/** Neutral studio lighting for inspecting a single asset. Uses no external HDR files. */
export function StudioLights() {
  return (
    <>
      <hemisphereLight args={["#ffffff", "#cfc6b8", 0.35]} />
      <directionalLight
        position={[1.5, 3, 2]}
        intensity={2.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-1}
        shadow-camera-right={1}
        shadow-camera-top={1}
        shadow-camera-bottom={-1}
        shadow-bias={-0.0002}
        shadow-normalBias={0.01}
      />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.6} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[6, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-4, 1, 2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={0.5} position={[4, 1, -2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} />
      </Environment>
    </>
  );
}
