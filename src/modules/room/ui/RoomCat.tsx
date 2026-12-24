"use client";

import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";
import { BED, CatModel, type CatMotion } from "@/modules/assets";
import { isTap, useHoverCursor, useReducedMotion } from "@/shared/three";
import { BED_PLACE } from "../config/layout";
import { useCatStore } from "../model/cat.store";
import { useProgressStore } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";

// --- Where the cat goes ------------------------------------------------------------
// Spots on the floor it likes, plus the bed (it hops up there for naps). Routes go via
// the open middle of the room so it never walks through furniture.
type Spot = { at: [number, number]; nap?: boolean };
const HUB: [number, number] = [0.5, 0.2];
const BED_SIDE: [number, number] = [BED_PLACE.x + BED.length / 2 + 0.35, BED_PLACE.z + 0.35];
const BED_TOP: [number, number, number] = [BED_PLACE.x + 0.45, BED.mattressTop + 0.07, BED_PLACE.z + 0.35];
const SPOTS: Spot[] = [
  { at: [2.4, -3.3] }, // by the chess rug
  { at: [-0.6, -4.1] }, // beside the desk chair
  { at: [4.6, -0.4] }, // under the music wall
  { at: [2.8, -2.0] }, // in the window's light
  { at: BED_SIDE, nap: true }, // → hops onto the bed
  { at: [1.2, 1.6] }, // middle of the room
];

const HOP_FROM = new THREE.Vector3(BED_SIDE[0], 0, BED_SIDE[1]);
const HOP_TO = new THREE.Vector3(...BED_TOP);
const SPEED = 0.32; // m/s, an unhurried walk on short legs

type Phase = "sit" | "walk" | "hop" | "nap";

/**
 * The room's cat. It sits a while, then wanders to another favourite spot (by the
 * chess rug, the desk, the window's light, the music wall…), and now and then hops
 * onto the bed for a nap. Click it (in the overview) to pet it: it purrs and hearts
 * float up.
 */
export function RoomCat() {
  const root = useRef<THREE.Group>(null);
  const coat = useCatStore((s) => s.coat);
  const motion = useRef<CatMotion>({ clip: "sit", speed: 0, look: 0, nod: 0, content: false });
  const reducedMotion = useReducedMotion();
  const idle = useRoomStore((s) => s.mode === "overview" && s.focusedId === null && s.entering === null);
  const { hovered, handlers } = useHoverCursor(idle);
  const [petted, setPetted] = useState(0); // bumps each pet, to replay the hearts

  // The brain: a little state machine, kept in a ref (no re-renders while it walks).
  const brain = useRef({
    phase: "sit" as Phase,
    timer: 3,
    path: [] as [number, number][],
    spot: SPOTS[0],
    pos: new THREE.Vector3(SPOTS[0].at[0], 0, SPOTS[0].at[1]),
    heading: 0,
    hop: 0,
    purr: 0,
  });

  const pet = (event: ThreeEvent<MouseEvent>) => {
    if (!idle || !isTap(event)) return;
    event.stopPropagation();
    brain.current.purr = 3;
    if (brain.current.phase === "walk") {
      brain.current.phase = "sit"; // stops for a fuss
      brain.current.timer = 4;
    }
    setPetted((n) => n + 1);
    useProgressStore.getState().record("pet-cat");
    purr();
  };

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const b = brain.current;
    const t = clock.elapsedTime;
    let speed = 0;
    b.timer -= delta;
    b.purr = Math.max(0, b.purr - delta);

    if (b.phase === "sit" && b.timer <= 0) {
      // Pick somewhere new and walk there via the middle of the room.
      const options = SPOTS.filter((s) => s !== b.spot);
      b.spot = options[Math.floor(Math.random() * options.length)];
      b.path = [HUB, b.spot.at];
      b.phase = "walk";
    } else if (b.phase === "walk") {
      const [tx, tz] = b.path[0];
      const dx = tx - b.pos.x;
      const dz = tz - b.pos.z;
      const dist = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz);
      let turn = want - b.heading;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      b.heading += turn * Math.min(1, delta * 6);
      const step = Math.min(dist, SPEED * delta * (Math.abs(turn) > 1 ? 0.3 : 1));
      b.pos.x += Math.sin(b.heading) * step;
      b.pos.z += Math.cos(b.heading) * step;
      speed = delta > 0 ? step / delta : 0;
      if (dist < 0.05) {
        b.path.shift();
        if (b.path.length === 0) {
          if (b.spot.nap) {
            b.phase = "hop";
            b.hop = 0;
          } else {
            b.phase = "sit";
            b.timer = 5 + Math.random() * 8;
          }
        }
      }
    } else if (b.phase === "hop") {
      // Up onto the bed in a little arc, then curl up.
      b.hop = Math.min(1, b.hop + delta * 1.4);
      const from = HOP_FROM;
      const to = HOP_TO;
      b.pos.lerpVectors(from, to, b.hop);
      b.pos.y += Math.sin(b.hop * Math.PI) * 0.35;
      b.heading = Math.atan2(to.x - from.x, to.z - from.z);
      if (b.hop >= 1) {
        b.phase = "nap";
        b.timer = 25 + Math.random() * 20;
      }
    } else if (b.phase === "nap" && b.timer <= 0) {
      b.pos.set(BED_SIDE[0], 0, BED_SIDE[1]); // hops down
      b.spot = SPOTS[4];
      b.phase = "sit";
      b.timer = 2;
    }

    // --- Pose -------------------------------------------------------------------
    const g = root.current;
    if (!g) return;
    g.position.copy(b.pos);
    g.rotation.y = b.heading;
    const m = motion.current;
    m.clip = b.phase === "hop" ? "stand" : b.phase;
    m.speed = speed;
    m.content = b.purr > 0;
    m.nod = b.purr > 0 ? -0.2 + (reducedMotion ? 0 : Math.sin(t * 9) * 0.03) : 0;
    m.look = b.phase === "sit" && b.purr === 0 && !reducedMotion ? Math.sin(t * 0.4) * 0.5 : 0;
  });

  return (
    <group ref={root} onClick={pet} {...handlers}>
      <CatModel coat={coat} motion={motion} />
      {/* Easier to click than the cat itself */}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[0.35, 0.36, 0.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {(hovered || petted > 0) && (
        <Html position={[0, 0.55, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <style>{"@keyframes cat-heart{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-36px)}}"}</style>
          {petted > 0 && (
            <div key={petted} className="animate-[cat-heart_1.6s_ease-out_forwards] text-center text-lg text-rose-500">
              ♥ ♥
            </div>
          )}
          {hovered && <div className="rounded-xl bg-neutral-900/85 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-lg">The cat · click to pet</div>}
        </Html>
      )}
    </group>
  );
}

// --- Purr ---------------------------------------------------------------------------
// A soft synthesised purr (Web Audio, no sound file): low rumbling noise pulsing ~25×/s.
let audio: AudioContext | null = null;
function purr() {
  try {
    audio ??= new AudioContext();
    const ctx = audio;
    const now = ctx.currentTime;
    const length = 1.8;
    const noise = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 180;
    const pulse = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.frequency.value = 24;
    lfoDepth.gain.value = 0.5;
    pulse.gain.value = 0.5;
    lfo.connect(lfoDepth).connect(pulse.gain);
    const volume = ctx.createGain();
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.35, now + 0.25);
    volume.gain.linearRampToValueAtTime(0, now + length);
    source.connect(lowpass).connect(pulse).connect(volume).connect(ctx.destination);
    lfo.start(now);
    source.start(now);
    lfo.stop(now + length);
  } catch {
    // No audio (old browser or blocked): petting still works.
  }
}
