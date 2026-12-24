"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { useProgressStore } from "../model/progress.store";

/** More than this in one frame is a jump to another place, not a step (metres). */
const TELEPORT = 0.6;

/** Counts the metres you walk in first person (mounted only then). */
export function StepCounter() {
  const last = useRef<{ x: number; z: number } | null>(null);
  const walked = useRef(0);
  useFrame(({ camera }) => {
    const { x, z } = camera.position;
    const from = last.current ?? { x, z };
    const step = Math.hypot(x - from.x, z - from.z);
    last.current = { x, z };
    if (step > TELEPORT) return;
    walked.current += step;
    if (walked.current < 1) return;
    const metres = Math.floor(walked.current);
    walked.current -= metres;
    useProgressStore.getState().record("walk", metres);
  });
  return null;
}
