"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { createCanvasTexture, useDisposable } from "@/shared/three";
import { OPPONENT } from "../content/opponent";
import { latest, useChessStore } from "../model/chess.store";
import { plainTexture } from "./useChessResources";

const [W, H] = [512, 208];

export function clockText(ms: number) {
  const total = Math.ceil(ms / 1000);
  // Tenths matter at the very end.
  if (ms < 10_000) return (Math.max(0, ms) / 1000).toFixed(1);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

interface Face {
  name: string;
  text: string;
  on: boolean;
}

function paint(ctx: CanvasRenderingContext2D, faces: Face[]) {
  ctx.fillStyle = "#0d0f14";
  ctx.fillRect(0, 0, W, H);
  faces.forEach(({ name, text, on }, i) => {
    const x = i * (W / 2);
    ctx.fillStyle = on ? "#ffb13d" : "#20242d";
    ctx.fillRect(x + 8, 8, W / 2 - 16, H - 16);
    ctx.fillStyle = on ? "#2a1700" : "#8a92a3";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 30px system-ui, sans-serif";
    ctx.fillText(name, x + W / 4, 50);
    ctx.font = `700 ${text.length > 5 ? 58 : 72}px system-ui, sans-serif`;
    ctx.fillText(text, x + W / 4, 128);
  });
}

/** The chess clock beside the board: the side to move lights up. */
export function ChessClock(props: { position: [number, number, number]; "rotation-y": number }) {
  const texture = useDisposable(() => createCanvasTexture(W, H, (ctx) => paint(ctx, [])));
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  const shown = useRef("");
  const lamps = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame(() => {
    const map = screen.current?.map;
    if (!map) return;
    const s = useChessStore.getState();
    const { turn } = latest(s).position;
    const going = s.activity === "game" && s.started && !s.result.over;
    // He is on the left from where you sit, you are on the right.
    const faces = [s.you === "w" ? "b" : "w", s.you].map((color, i): Face => ({
      name: i ? "YOU" : OPPONENT.name.toUpperCase(),
      text: s.clock === "off" || s.activity !== "game" || !s.started ? (color === "w" ? "White" : "Black") : clockText(s.time[color as "w" | "b"]),
      on: going && turn === color,
    }));
    const key = JSON.stringify(faces);
    if (key === shown.current) return;
    shown.current = key;
    paint((map.image as HTMLCanvasElement).getContext("2d")!, faces);
    map.needsUpdate = true;
    faces.forEach((f, i) => {
      const lamp = lamps.current[i];
      if (lamp) lamp.emissiveIntensity = f.on ? 1.6 : 0;
    });
  });

  return (
    <group {...props}>
      <RoundedBox args={[0.124, 0.05, 0.036]} radius={0.006} smoothness={3} position-y={0.025} castShadow receiveShadow raycast={() => null}>
        <meshPhysicalMaterial map={plainTexture()} color="#2a2d34" roughness={0.45} clearcoat={0.4} clearcoatRoughness={0.3} />
      </RoundedBox>
      <mesh position={[0, 0.0262, 0.0183]} raycast={() => null}>
        <planeGeometry args={[0.108, 0.0439]} />
        <meshBasicMaterial ref={screen} map={texture} toneMapped={false} />
      </mesh>
      {[-1, 1].map((side, i) => (
        <mesh key={side} position={[side * 0.03, 0.0525, 0]} raycast={() => null}>
          <boxGeometry args={[0.03, 0.006, 0.014]} />
          <meshStandardMaterial
            ref={(m) => {
              lamps.current[i] = m;
            }}
            color="#5a4a30"
            emissive="#ffab2e"
            emissiveIntensity={0}
            roughness={0.5}
          />
        </mesh>
      ))}
    </group>
  );
}
