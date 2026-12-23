"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { Model } from "../../../lib/Model";
import { preloadModel } from "../../../lib/models";
import { CASE, PC_MODEL } from "../lib/specs";

preloadModel(PC_MODEL);

/** The lit fans, memory and logos show their own colours, whatever the time of day. */
const restyle = (m: THREE.Material, mesh: THREE.Mesh) => {
  if (m.name === "Build") return;
  mesh.castShadow = false;
  if (m.name === "Glow") m.toneMapped = false;
  else m.depthWrite = false; // glass
};

/**
 * Your gaming PC: a black glass-sided tower with the whole build inside (motherboard,
 * graphics card, liquid cooler, memory, fans, power supply and cables), and an external
 * hard drive on top. Origin = the floor under its centre; glass side +X, front -Z.
 */
export function GamingPc() {
  const led = useRef<THREE.MeshBasicMaterial>(null);
  // Hard-drive activity light: bursts of quick flickers, then rests.
  useFrame(({ clock }) => {
    const m = led.current;
    if (!m) return;
    const t = clock.elapsedTime;
    const burst = Math.sin(t * 0.9) > 0.2;
    const on = burst ? Math.sin(t * 38) + Math.sin(t * 23) > 0 : true;
    m.color.set(on ? "#3fb6ff" : "#0a2a40");
  });
  return (
    <group>
      <Model file={PC_MODEL} ground={false} restyle={restyle} />

      {/* External hard drive on top, with its activity light */}
      <group position={[-0.05, CASE.height, 0.12]}>
        <RoundedBox args={[0.085, 0.022, 0.125]} radius={0.006} position-y={0.011} castShadow>
          <meshStandardMaterial color="#26282e" roughness={0.5} metalness={0.3} />
        </RoundedBox>
        <mesh position={[0.025, 0.0225, 0.05]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.0035, 12]} />
          <meshBasicMaterial ref={led} color="#3fb6ff" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
