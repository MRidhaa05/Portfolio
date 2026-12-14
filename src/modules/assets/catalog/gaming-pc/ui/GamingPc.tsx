"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { Model } from "../../../lib/Model";
import { preloadModel } from "../../../lib/models";
import { CASE, PC_MODEL } from "../lib/specs";

preloadModel(PC_MODEL.file);

const ALU = { color: "#111215", roughness: 0.38, metalness: 0.75 } as const; // black brushed aluminium

/**
 * Your gaming PC: the downloaded build (motherboard, graphics card, tower cooler,
 * RGB memory and fans, PSU cover — gaming_desktop_pc.glb, only the tower kept) inside
 * a black aluminium case with a tinted glass side facing +X and a solid panel behind
 * the motherboard (see PC_MODEL for how the file is turned).
 */
export function GamingPc() {
  const { width: W, height: H, depth: D, panel: P } = CASE;
  const rail = 0.012;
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
    // The whole case stands on its rubber feet (8 mm), so they rest on the desk instead of sinking into it.
    <group position-y={CASE.feet}>
      {/* The build */}
      <Model file={PC_MODEL.file} rotationY={PC_MODEL.rotationY} ground={false} position={[0, P, 0]} />

      {/* Case: bottom plate, solid side behind the motherboard, frame rails, glass side */}
      <RoundedBox args={[W, P, D]} radius={0.002} position={[0, P / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...ALU} />
      </RoundedBox>
      <RoundedBox args={[P, H, D]} radius={0.002} position={[-W / 2 + P / 2, H / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...ALU} />
      </RoundedBox>
      {[
        [W / 2 - rail / 2, D / 2 - rail / 2],
        [W / 2 - rail / 2, -D / 2 + rail / 2],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, H / 2, z]} castShadow>
          <boxGeometry args={[rail, H, rail]} />
          <meshStandardMaterial {...ALU} />
        </mesh>
      ))}
      {[rail / 2, H - rail / 2].map((y) => (
        <mesh key={y} position={[W / 2 - rail / 2, y, 0]} castShadow>
          <boxGeometry args={[rail, rail, D]} />
          <meshStandardMaterial {...ALU} />
        </mesh>
      ))}
      <mesh position={[W / 2 - 0.002, H / 2, 0]}>
        <boxGeometry args={[0.004, H - rail * 2, D - rail * 2]} />
        <meshPhysicalMaterial color="#1a1d24" transparent opacity={0.16} roughness={0.05} metalness={0} clearcoat={1} depthWrite={false} />
      </mesh>
      {/* External hard drive on top, with its activity light */}
      <group position={[-0.05, H, 0.12]}>
        <RoundedBox args={[0.085, 0.022, 0.125]} radius={0.006} position-y={0.011} castShadow>
          <meshStandardMaterial color="#26282e" roughness={0.5} metalness={0.3} />
        </RoundedBox>
        <mesh position={[0.025, 0.0225, 0.05]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.0035, 12]} />
          <meshBasicMaterial ref={led} color="#3fb6ff" toneMapped={false} />
        </mesh>
      </group>
      {/* Feet */}
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[sx * (W / 2 - 0.03), -CASE.feet / 2, sz * (D / 2 - 0.05)]}>
          <cylinderGeometry args={[0.012, 0.014, CASE.feet, 16]} />
          <meshStandardMaterial color="#0b0b0c" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
