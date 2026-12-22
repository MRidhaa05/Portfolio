"use client";

import { RoundedBox } from "@react-three/drei";
import type { ReactNode } from "react";

export interface FlatScreenProps {
  /** Visible picture size (metres). */
  width: number;
  height: number;
  /** The picture: drawn on the glass, i.e. at z = FLAT_SCREEN.glass (e.g. a plane or a DOM overlay). */
  children?: ReactNode;
}

/** Depths (metres) from the wall: the slim back housing, then the panel, then its glass. */
export const FLAT_SCREEN = { mount: 0.022, panel: 0.009, glass: 0.0325 } as const;

/**
 * A modern wall-mounted flat-screen TV: near-borderless glossy panel in a thin
 * brushed-metal frame, a slim back housing on a hidden wall bracket and a tiny
 * standby light. Origin = centre of the picture, back against the wall (z = 0), facing +Z.
 */
export function FlatScreen({ width, height, children }: FlatScreenProps) {
  const side = 0.007;
  const bottom = 0.012;
  const frameW = width + side * 2;
  const frameH = height + side + bottom;
  const panelZ = FLAT_SCREEN.mount + FLAT_SCREEN.panel / 2;
  return (
    <group>
      {/* Back housing on its bracket (smaller than the panel, so the TV looks like it floats) */}
      <RoundedBox args={[width * 0.62, height * 0.6, FLAT_SCREEN.mount]} radius={0.008} position-z={FLAT_SCREEN.mount / 2} castShadow>
        <meshStandardMaterial color="#1c1d21" roughness={0.6} metalness={0.2} />
      </RoundedBox>
      {/* Panel with its thin metal frame */}
      <RoundedBox
        args={[frameW, frameH, FLAT_SCREEN.panel]}
        radius={0.003}
        smoothness={3}
        position={[0, (side - bottom) / 2, panelZ]}
        castShadow
      >
        <meshStandardMaterial color="#202226" roughness={0.32} metalness={0.75} />
      </RoundedBox>
      {/* Glossy black glass (what you see where the picture doesn't cover it) */}
      <mesh position-z={FLAT_SCREEN.glass - 0.0004}>
        <planeGeometry args={[width, height]} />
        <meshPhysicalMaterial color="#040406" roughness={0.06} metalness={0} clearcoat={1} clearcoatRoughness={0.04} />
      </mesh>
      {/* Standby light, bottom centre */}
      <mesh position={[0, -height / 2 - bottom / 2, FLAT_SCREEN.glass]}>
        <circleGeometry args={[0.0022, 12]} />
        <meshBasicMaterial color="#ff4040" toneMapped={false} />
      </mesh>
      <group position-z={FLAT_SCREEN.glass}>{children}</group>
    </group>
  );
}
