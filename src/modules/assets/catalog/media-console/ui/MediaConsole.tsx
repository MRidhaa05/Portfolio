"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { createWoodTexture, palette, useDisposable } from "@/shared/three";

/** Console size (metres). Origin = floor, centre; back against the wall (-Z). */
export const CONSOLE = { width: 1.8, height: 0.5, depth: 0.42 } as const;

/** A tower speaker with two drivers. */
function Speaker({ x }: { x: number }) {
  return (
    <group position-x={x}>
      <RoundedBox args={[0.24, 1.0, 0.3]} radius={0.015} position-y={0.5} castShadow receiveShadow>
        <meshStandardMaterial color="#1b1b1e" roughness={0.6} />
      </RoundedBox>
      {[0.78, 0.52, 0.3].map((y, i) => (
        <mesh key={y} position={[0, y, 0.151]}>
          <circleGeometry args={[i === 0 ? 0.035 : 0.075, 32]} />
          <meshStandardMaterial color="#2c2c31" roughness={0.4} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** Low walnut media console with a record player on top and tower speakers either side. */
export function MediaConsole() {
  const walnut = useDisposable(() =>
    createWoodTexture({ base: palette.walnut, grain: palette.walnutGrain, seed: 52, density: 24, repeat: [2, 1] }),
  );
  const platter = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (platter.current) platter.current.rotation.y -= delta * 3.5; // 33⅓ rpm
  });
  const { width: W, height: H, depth: D } = CONSOLE;
  return (
    <group>
      <RoundedBox args={[W, H - 0.1, D]} radius={0.01} position-y={0.1 + (H - 0.1) / 2} castShadow receiveShadow>
        <meshStandardMaterial map={walnut} roughness={0.5} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 - 0.08), 0.05, 0]} castShadow>
          <boxGeometry args={[0.04, 0.1, D - 0.08]} />
          <meshStandardMaterial color={palette.metal} metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      {/* Record player */}
      <group position={[-0.45, H, 0]}>
        <RoundedBox args={[0.45, 0.08, 0.35]} radius={0.01} position-y={0.04} castShadow>
          <meshStandardMaterial color="#d9c6a5" roughness={0.6} />
        </RoundedBox>
        <mesh ref={platter} position={[-0.03, 0.09, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.012, 48]} />
          <meshStandardMaterial color="#111113" roughness={0.35} />
        </mesh>
        <mesh position={[-0.03, 0.097, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.002, 24]} />
          <meshStandardMaterial color="#c4303b" roughness={0.6} />
        </mesh>
        <mesh position={[0.16, 0.1, -0.05]} rotation-y={0.5}>
          <boxGeometry args={[0.012, 0.012, 0.2]} />
          <meshStandardMaterial color="#b8bcc4" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      {/* A small stack of records */}
      <RoundedBox args={[0.32, 0.04, 0.32]} radius={0.004} position={[0.45, H + 0.02, 0]} castShadow>
        <meshStandardMaterial color="#2a2a2e" roughness={0.7} />
      </RoundedBox>
      <Speaker x={-W / 2 - 0.25} />
      <Speaker x={W / 2 + 0.25} />
    </group>
  );
}
