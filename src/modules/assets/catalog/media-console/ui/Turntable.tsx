"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { palette, useDisposable, useReducedMotion } from "@/shared/three";
import { TURNTABLE } from "../lib/dimensions";
import { createDustCover, createPlinth, createRecord, createRecordTexture, createTurntableBlack, createTurntableMetal } from "../lib/turntable";

const { record } = TURNTABLE;
/** 33⅓ turns a minute, in radians a second. */
const SPEED = ((100 / 3) * Math.PI * 2) / 60;

/** Turntable with a record going round under the needle and its dust cover open. */
export function Turntable() {
  const plinth = useDisposable(createPlinth);
  const metal = useDisposable(createTurntableMetal);
  const black = useDisposable(createTurntableBlack);
  const cover = useDisposable(createDustCover);
  const vinyl = useDisposable(createRecord);
  const face = useDisposable(createRecordTexture);
  const reduced = useReducedMotion();
  const disc = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (disc.current && !reduced) disc.current.rotation.y -= delta * SPEED;
  });
  return (
    <group>
      <mesh geometry={plinth} castShadow receiveShadow>
        <meshStandardMaterial color={palette.ivory} roughness={0.45} />
      </mesh>
      <mesh geometry={metal} castShadow>
        <meshStandardMaterial color="#c3c6cc" roughness={0.28} metalness={0.8} />
      </mesh>
      <mesh geometry={black}>
        <meshStandardMaterial color="#1a1a1d" roughness={0.6} />
      </mesh>
      <mesh ref={disc} geometry={vinyl} position={[record.x, record.y - 0.0012, record.z]}>
        <meshStandardMaterial map={face} roughness={0.32} metalness={0.1} />
      </mesh>
      <mesh geometry={cover} raycast={() => null}>
        <meshStandardMaterial color="#cfdbe2" roughness={0.08} transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </group>
  );
}
