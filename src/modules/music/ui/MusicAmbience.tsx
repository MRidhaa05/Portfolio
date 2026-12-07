"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { MUSIC } from "../config/music";
import { useMusicStore } from "../model/music.store";

/** Coloured glow on the wall behind the TV, in the current artist's colour. */
export function MusicAmbience({ intensity = 2.5 }: { intensity?: number }) {
  const light = useRef<THREE.PointLight>(null);
  const target = new THREE.Color();
  useFrame((_, delta) => {
    const { channelId } = useMusicStore.getState();
    const channel = MUSIC.find((c) => c.id === channelId) ?? MUSIC[0];
    target.set(channel.theme.accent);
    light.current?.color.lerp(target, 1 - Math.exp(-3 * delta));
  });
  return <pointLight ref={light} intensity={intensity} distance={3.2} decay={1.6} color={MUSIC[0].theme.accent} />;
}
