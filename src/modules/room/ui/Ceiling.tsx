"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { createWoodTexture, palette, useDisposable } from "@/shared/three";
import { TRAY } from "../config/ceiling";
import { ROOM } from "../config/room";
import { ambience } from "../lib/ambience";
import { createBeams, createBorder, createFittings, createGlowTexture, createLamps } from "../lib/ceilingGeometry";

const { width, depth, height, wallThickness: t } = ROOM;

/** Brighter than the texture: hardly any daylight reaches the beams. */
const WOOD_LIFT = new THREE.Color(1.6, 1.5, 1.4);
const PLASTER = new THREE.Color("#f1ebe2");
/** The lights' covers, switched off and on (brighter than white, so they glow). */
const LAMP_OFF = new THREE.Color("#d9d5cd");
const LAMP_ON = new THREE.Color("#ffdcae").multiplyScalar(2.2);

/**
 * The ceiling and its lights (config/ceiling.ts). The lights come on only at night, with
 * `ambience.ceiling`; what they shine on the room is in RoomLighting. Every material is
 * see-through-ready from the start, because the whole ceiling fades away in the overview.
 */
export function Ceiling() {
  const slab = useRef<THREE.MeshBasicMaterial>(null);
  const border = useRef<THREE.MeshStandardMaterial>(null);
  const lamps = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const borderShape = useDisposable(createBorder);
  const beamShape = useDisposable(createBeams);
  const lampShape = useDisposable(createLamps);
  const fittingShape = useDisposable(createFittings);
  const glowMap = useDisposable(createGlowTexture);
  const grain = useDisposable(() => createWoodTexture({ base: palette.walnut, grain: palette.walnutGrain, seed: 31, density: 60, repeat: [1, 1] }));

  useFrame(() => {
    // Darker still at night, so the glow around its edge stands out.
    slab.current?.color.copy(PLASTER).multiplyScalar(ambience.ceilingGlow * (1.25 - 0.7 * ambience.ceiling));
    if (border.current) border.current.emissiveIntensity = ambience.ceilingGlow;
    if (lamps.current) {
      // So bright that they would still show as floating lines when the ceiling has faded: dim them with it.
      const seen = lamps.current.opacity;
      lamps.current.color.lerpColors(LAMP_OFF, LAMP_ON, ambience.ceiling * seen).multiplyScalar(seen);
    }
    glow.current?.color.setScalar(ambience.ceiling * 0.6);
  });

  return (
    <group>
      {/* Unlit: the ring hangs so close that a real light would burn a white spot into it. */}
      <mesh position={[0, height + t / 2, -t / 2]}>
        <boxGeometry args={[width + t * 2, t, depth + t]} />
        <meshBasicMaterial ref={slab} transparent />
      </mesh>
      {/* The lights' glow on the raised middle, added on top of it. */}
      <mesh position={[0, height - 0.002, 0]} rotation-x={Math.PI / 2} renderOrder={1} raycast={() => null}>
        <planeGeometry args={[TRAY * 2, TRAY * 2]} />
        <meshBasicMaterial ref={glow} map={glowMap} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh geometry={borderShape} receiveShadow>
        {/* Lit mostly by itself: the room's lights all shine down, so it would look muddy. */}
        <meshStandardMaterial ref={border} color="#f4f1ec" roughness={1} emissive="#e9e4dc" emissiveIntensity={0.7} transparent />
      </mesh>
      <mesh geometry={beamShape} receiveShadow>
        <meshStandardMaterial map={grain} color={WOOD_LIFT} roughness={0.6} emissive="#2a1a10" transparent />
      </mesh>
      <mesh geometry={fittingShape}>
        <meshStandardMaterial color={palette.charcoal} roughness={0.5} metalness={0.3} transparent />
      </mesh>
      <mesh geometry={lampShape}>
        <meshBasicMaterial ref={lamps} transparent />
      </mesh>
    </group>
  );
}
