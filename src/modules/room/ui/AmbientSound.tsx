"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";
import { TIME_OF_DAY } from "../config/timeOfDay";
import { roomLayout } from "../config/layout";
import { ambience } from "../lib/ambience";
import { ambientSound } from "../lib/ambientSound";
import { useMenuStore } from "../model/menu.store";

const pc = roomLayout.find((i) => i.id === "gaming-pc")?.position ?? [0, 0, 0];
const PC = new THREE.Vector3(pc[0], pc[1] + 0.25, pc[2]);
const BRIGHTEST = TIME_OF_DAY.afternoon.hemi.intensity;
const DARKEST = TIME_OF_DAY.night.hemi.intensity;

/**
 * Plays the room's ambient sound (lib/ambientSound.ts) while it's on in Settings:
 * it starts at the first click or key press (browsers require one), the PC hums
 * louder as the camera gets close, and crickets chirp after dark.
 */
export function AmbientSound() {
  const on = useMenuStore((s) => s.ambient);

  useEffect(() => {
    if (!on) {
      ambientSound.stop();
      return;
    }
    const begin = () => ambientSound.start();
    window.addEventListener("pointerdown", begin);
    window.addEventListener("keydown", begin);
    return () => {
      window.removeEventListener("pointerdown", begin);
      window.removeEventListener("keydown", begin);
    };
  }, [on]);

  useFrame(({ camera }) => {
    if (!on) return;
    const near = THREE.MathUtils.clamp(1 - (camera.position.distanceTo(PC) - 0.6) / 3.5, 0, 1);
    const darkness = THREE.MathUtils.clamp((BRIGHTEST - ambience.hemiIntensity) / (BRIGHTEST - DARKEST), 0, 1);
    ambientSound.mix(near, darkness);
  });

  return null;
}
