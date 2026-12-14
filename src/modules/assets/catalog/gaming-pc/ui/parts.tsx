"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { DYNAMIC, useDisposable } from "@/shared/three";

/** RGB theme colour (fans, memory, card). */
export const ACCENT = "#9b6bff";
/** Shared finishes. */
export const FINISH = {
  heatsink: { color: "#2a2c32", roughness: 0.3, metalness: 0.85 },
  alu: { color: "#9ea4ad", roughness: 0.28, metalness: 0.95 },
  copper: { color: "#c47a4a", roughness: 0.25, metalness: 1 },
  gold: { color: "#d4a94a", roughness: 0.25, metalness: 1 },
  plastic: { color: "#141518", roughness: 0.55, metalness: 0.05 },
} as const;

/** Square fan frame with a round opening (extruded), centred on z = 0. */
function createFrame(size: number, thickness: number) {
  const half = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half, -half);
  shape.lineTo(half, -half);
  shape.lineTo(half, half);
  shape.lineTo(-half, half);
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, size * 0.46, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 40 });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

interface FanProps {
  position: [number, number, number];
  size?: number;
  rotation?: [number, number, number];
  speed?: number;
  /** Depth of the fan (metres). Case fans are 25 mm; graphics-card fans are slimmer. */
  thickness?: number;
  /** Square frame with RGB rings (case fans). Off: just the round shroud (graphics-card fans). */
  frame?: boolean;
}

/**
 * A fan facing +Z, built like the real thing: an open square frame (or a round
 * shroud), and inside it a hub with seven pitched blades that spin. Everything stays
 * within the fan's depth, so nothing pokes out of the frame.
 */
export function Fan({ position, size = 0.12, rotation, speed = 1, thickness = 0.025, frame = true }: FanProps) {
  const rotor = useRef<THREE.Group>(null);
  const frameGeometry = useDisposable(() => createFrame(size, thickness));
  useFrame((_, delta) => {
    if (rotor.current) rotor.current.rotation.z -= delta * 2.2 * speed;
  });
  const r = size * 0.46; // radius of the opening
  const blade = { inner: r * 0.3, outer: r * 0.93, chord: size * 0.16 };
  const bladeLength = blade.outer - blade.inner;
  return (
    <group position={position} rotation={rotation}>
      {frame ? (
        <>
          <mesh geometry={frameGeometry} castShadow>
            <meshStandardMaterial color="#0f1013" roughness={0.55} metalness={0.2} />
          </mesh>
          {/* RGB rings on both faces */}
          {[1, -1].map((side) => (
            <mesh key={side} position-z={side * (thickness / 2 + 0.0022)} rotation-y={side < 0 ? Math.PI : 0}>
              <ringGeometry args={[r * 1.0, r * 1.07, 48]} />
              <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={side > 0 ? 2.2 : 1.4} toneMapped={false} />
            </mesh>
          ))}
        </>
      ) : (
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[r * 1.02, r * 1.02, thickness, 40, 1, true]} />
          <meshStandardMaterial color="#141518" roughness={0.5} metalness={0.3} side={THREE.DoubleSide} />
        </mesh>
      )}
      <group ref={rotor} userData={DYNAMIC}>
        {/* Hub (its axis along the fan's axis) with a cap */}
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[blade.inner, blade.inner, thickness * 0.7, 24]} />
          <meshStandardMaterial color="#1a1b20" roughness={0.4} metalness={0.3} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => (
          <group key={i} rotation-z={(i / 7) * Math.PI * 2}>
            {/* Pitched about its own long axis, slightly swept */}
            <mesh position-y={blade.inner + bladeLength / 2} rotation={[0, 0.55, 0.22]}>
              <boxGeometry args={[blade.chord, bladeLength, 0.0015]} />
              <meshStandardMaterial color="#d8d6ff" roughness={0.35} transparent opacity={0.6} emissive={ACCENT} emissiveIntensity={0.35} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
