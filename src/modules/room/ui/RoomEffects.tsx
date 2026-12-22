"use client";

import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode, type BloomEffect } from "postprocessing";
import { useRef } from "react";
import * as THREE from "three";
import { useRenderQuality } from "@/shared/three";
import { TIME_OF_DAY } from "../config/timeOfDay";
import { ambience } from "../lib/ambience";

/** The part of the N8AO pass we adjust each frame (n8ao ships no types). */
interface AoPass {
  configuration: { intensity: number };
}

// How dark the room is, from the sky fill: 0 on a bright afternoon, 1 at night.
const BRIGHTEST = TIME_OF_DAY.afternoon.hemi.intensity;
const DARKEST = TIME_OF_DAY.night.hemi.intensity;
const darkness = () => THREE.MathUtils.clamp((BRIGHTEST - ambience.hemiIntensity) / (BRIGHTEST - DARKEST), 0, 1);

/** Bloom and ambient occlusion from bright day (0) to night (1). */
const BY_DARKNESS = {
  bloomThreshold: [2.8, 0.42],
  bloomIntensity: [0.2, 0.95],
  ao: [2.2, 1.4],
} as const;

/**
 * Post effects for the room:
 * - ambient occlusion: soft contact shadows in corners, under furniture and where
 *   objects meet, so the room looks less flat;
 * - bloom: things that give off light (lamp shades, screens, RGB, the PC) glow
 *   softly — strongly at night, hardly at all on a bright afternoon. It follows the
 *   time of day (via the blended `ambience`);
 * - the same filmic tone mapping the room had before.
 * They switch off on slower devices (render quality 0, see SceneCanvas).
 */
export function RoomEffects() {
  const level = useRenderQuality((s) => s.level);
  const bloom = useRef<BloomEffect>(null);
  const ao = useRef<AoPass>(null);

  useFrame(() => {
    const d = darkness();
    const mix = ([day, night]: readonly [number, number]) => day + (night - day) * d;
    if (bloom.current) {
      bloom.current.intensity = mix(BY_DARKNESS.bloomIntensity);
      bloom.current.luminanceMaterial.threshold = mix(BY_DARKNESS.bloomThreshold);
    }
    if (ao.current) ao.current.configuration.intensity = mix(BY_DARKNESS.ao);
  });

  if (level === 0) return null;
  return (
    <EffectComposer multisampling={level === 2 ? 4 : 0} enableNormalPass={false}>
      <N8AO
        ref={ao}
        halfRes={level < 2}
        quality={level === 2 ? "medium" : "low"}
        aoRadius={0.55}
        distanceFalloff={0.6}
        intensity={BY_DARKNESS.ao[0]}
        color="#000000"
      />
      <Bloom
        ref={bloom}
        mipmapBlur
        luminanceThreshold={BY_DARKNESS.bloomThreshold[0]}
        luminanceSmoothing={0.25}
        intensity={BY_DARKNESS.bloomIntensity[0]}
        radius={0.7}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
