"use client";

import { RoundedBox } from "@react-three/drei";
import { useDisposable } from "@/shared/three";
import { createPlatformRubberTexture, createPlatformWoodTexture } from "../lib/platformTextures";
import type { AssetProps } from "../../../model/types";
import { Barbell } from "./parts";

/** Platform size (metres): 2.4 × 2.4 and 5 cm high, like a commercial Olympic lifting platform. */
export const PLATFORM = { size: 2.4, height: 0.05 } as const;
const FRAME = 0.045; // powder-coated steel frame round the edge
const LIP = 0.004; // the frame stands a few millimetres proud of the surface
const WOOD = 1.2; // oak lifting strip in the middle (where you stand)
const GAP = 0.006; // dark joint between the wood and the rubber
const INNER = PLATFORM.size - FRAME * 2;
const RUBBER = (INNER - WOOD) / 2 - GAP; // drop zones either side, where the plates land
const BAR_Z = 0.15; // the bar rests a little in front of the middle
const BAR_AT = 0.5 + BAR_Z / INNER; // bar position down the textures (their top edge is the back, -Z)

/**
 * Olympic deadlift platform: an oak centre strip for your feet, charcoal rubber drop
 * zones for the plates, all inside a black steel frame, with a loaded barbell (bar along X).
 */
export function DeadliftPlatform({ active = false }: AssetProps) {
  const wood = useDisposable(() => createPlatformWoodTexture(BAR_AT));
  const rubberLeft = useDisposable(() => createPlatformRubberTexture(17, BAR_AT));
  const rubberRight = useDisposable(() => createPlatformRubberTexture(29, BAR_AT));
  const { size, height } = PLATFORM;
  const top = height + 0.0005;
  const side = WOOD / 2 + GAP + RUBBER / 2;

  return (
    <group>
      {/* Base slab (its sides read as thick rubber) */}
      <mesh position-y={height / 2} castShadow receiveShadow>
        <boxGeometry args={[INNER, height, INNER]} />
        <meshStandardMaterial color="#141518" roughness={0.9} />
      </mesh>

      {/* Oak centre strip, varnished */}
      <mesh position-y={top} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[WOOD, INNER]} />
        <meshPhysicalMaterial map={wood} roughness={0.45} clearcoat={0.35} clearcoatRoughness={0.4} />
      </mesh>

      {/* Rubber drop zones */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * side, top, 0]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[RUBBER, INNER]} />
          <meshStandardMaterial map={s < 0 ? rubberLeft : rubberRight} roughness={0.85} />
        </mesh>
      ))}

      {/* Steel frame: two long sides and two ends, slightly rounded */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <RoundedBox args={[FRAME, height + LIP, size]} radius={0.006} smoothness={2} position={[s * (size / 2 - FRAME / 2), (height + LIP) / 2, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#202226" roughness={0.42} metalness={0.65} />
          </RoundedBox>
          <RoundedBox args={[INNER, height + LIP, FRAME]} radius={0.006} smoothness={2} position={[0, (height + LIP) / 2, s * (size / 2 - FRAME / 2)]} castShadow receiveShadow>
            <meshStandardMaterial color="#202226" roughness={0.42} metalness={0.65} />
          </RoundedBox>
        </group>
      ))}

      {/* Bar resting on its plates (while you're lifting, the room's deadlift game moves its own) */}
      {!active && <Barbell position={[0, height, BAR_Z]} />}
    </group>
  );
}
