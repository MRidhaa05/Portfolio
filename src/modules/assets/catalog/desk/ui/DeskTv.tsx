"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { useDisposable, useReducedMotion } from "@/shared/three";
import { WALL_TV } from "../lib/dimensions";
import { createBacklightTexture, createTvMaterial, createTvTexture } from "../lib/tvTexture";

/** Metres. The picture sits a little inside a black border, in a metal frame that stands off the wall. */
const BORDER = 0.009;
const CHIN = 0.02;
const FRAME = 0.006;
const BODY = { back: 0.02, depth: 0.034 } as const;
const FRONT = BODY.back + BODY.depth;
const BAR = { width: 0.86, height: 0.062, depth: 0.075, gap: 0.055 } as const;

/**
 * The 55″ gaming TV above the desk: a metal-framed panel standing off the wall with light
 * glowing behind it, a soundbar underneath, and a racing game waiting on its title screen.
 * Origin = the middle of the picture, on the wall, facing +Z.
 */
export function DeskTv() {
  const { width, height } = WALL_TV;
  const picture = useDisposable(createTvTexture);
  const screen = useDisposable(() => createTvMaterial(picture));
  const glow = useDisposable(createBacklightTexture);
  const reduced = useReducedMotion();
  const panel = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!panel.current || reduced) return;
    (panel.current.material as THREE.ShaderMaterial).uniforms.uTravel.value = (clock.elapsedTime * 1.5) % 1000;
  });

  const outerW = width + (BORDER + FRAME) * 2;
  const outerH = height + BORDER + CHIN + FRAME * 2;
  const middle = (BORDER - CHIN) / 2;
  const bottom = -height / 2 - CHIN - FRAME;
  const barY = bottom - BAR.gap - BAR.height / 2;
  return (
    <group>
      {/* Light on the wall */}
      <mesh position={[0, middle, 0.007]} raycast={() => null}>
        <planeGeometry args={[outerW * 1.5, outerH * 1.75]} />
        <meshBasicMaterial map={glow} transparent opacity={0.8} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Housing on its bracket, then the panel in its metal frame */}
      <RoundedBox args={[width * 0.7, height * 0.66, BODY.back + 0.004]} radius={0.008} position-z={BODY.back / 2 + 0.002} castShadow>
        <meshStandardMaterial color="#131417" roughness={0.6} metalness={0.2} />
      </RoundedBox>
      <RoundedBox args={[outerW, outerH, BODY.depth]} radius={0.005} smoothness={3} position={[0, middle, BODY.back + BODY.depth / 2]} castShadow>
        <meshStandardMaterial color="#3a3c42" roughness={0.3} metalness={0.85} />
      </RoundedBox>
      <mesh position={[0, middle, FRONT + 0.0004]}>
        <planeGeometry args={[outerW - FRAME * 2, outerH - FRAME * 2]} />
        <meshStandardMaterial color="#060608" roughness={0.18} metalness={0.1} />
      </mesh>
      <mesh ref={panel} position-z={FRONT + 0.001} material={screen}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {/* Standby light in the chin */}
      <mesh position={[0, -height / 2 - CHIN / 2, FRONT + 0.001]}>
        <planeGeometry args={[0.022, 0.0025]} />
        <meshBasicMaterial color="#e8ecff" toneMapped={false} />
      </mesh>

      {/* Soundbar: black fabric, with three small lights */}
      <group position={[0, barY, BAR.depth / 2 + 0.006]}>
        <RoundedBox args={[BAR.width, BAR.height, BAR.depth]} radius={0.02} smoothness={5} castShadow>
          <meshStandardMaterial color="#17181b" roughness={0.95} />
        </RoundedBox>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[(i - 1) * 0.012, -0.012, BAR.depth / 2 + 0.0006]}>
            <circleGeometry args={[0.0018, 10]} />
            <meshBasicMaterial color="#e8ecff" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
