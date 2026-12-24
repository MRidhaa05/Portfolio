"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";
import { roomLayout } from "../config/layout";
import { ambientSound } from "../lib/ambientSound";
import { useMenuStore } from "../model/menu.store";

const pc = roomLayout.find((i) => i.id === "gaming-pc")?.position ?? [0, 0, 0];
const PC = new THREE.Vector3(pc[0], pc[1] + 0.25, pc[2]);

/**
 * Plays the room's ambient sound (lib/ambientSound.ts) while it's on in Settings:
 * it starts at the first click or key press (browsers require one), and the PC hums
 * very softly when the camera is close.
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
    if (on) ambientSound.mix(camera.position.distanceTo(PC));
  });

  return null;
}
