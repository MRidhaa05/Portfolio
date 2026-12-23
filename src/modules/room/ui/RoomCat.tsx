"use client";

import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";
import { BED } from "@/modules/assets";
import { isTap, useHoverCursor, useReducedMotion } from "@/shared/three";
import { BED_PLACE } from "../config/layout";
import { useProgressStore } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";

// --- Where the cat goes ------------------------------------------------------------
// Spots on the floor it likes, plus the bed (it hops up there for naps). Routes go via
// the open middle of the room so it never walks through furniture.
type Spot = { at: [number, number]; nap?: boolean };
const HUB: [number, number] = [0.5, 0.2];
const BED_SIDE: [number, number] = [BED_PLACE.x + BED.length / 2 + 0.35, BED_PLACE.z + 0.35];
const BED_TOP: [number, number, number] = [BED_PLACE.x + 0.45, BED.mattressTop + 0.1, BED_PLACE.z + 0.35];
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
const SPEED = 0.42; // m/s, an unhurried walk
const FUR = "#2a2725";
const BELLY = "#e8e2d8";

type Phase = "sit" | "walk" | "hop" | "nap";

/** A small procedural cat: body, head with ears, tail, four legs. Origin between its paws, facing +Z. */
function CatBody({ legs, tail, head, body }: { legs: React.RefObject<(THREE.Group | null)[]>; tail: React.RefObject<THREE.Group | null>; head: React.RefObject<THREE.Group | null>; body: React.RefObject<THREE.Group | null> }) {
  const fur = <meshStandardMaterial color={FUR} roughness={0.9} />;
  return (
    <group ref={body}>
      {/* Body and chest */}
      <mesh position={[0, 0.17, 0]} scale={[0.11, 0.1, 0.21]} castShadow>
        <sphereGeometry args={[1, 18, 14]} />
        {fur}
      </mesh>
      <mesh position={[0, 0.155, 0.1]} scale={[0.07, 0.07, 0.07]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color={BELLY} roughness={0.95} />
      </mesh>
      {/* Head, ears, eyes, nose */}
      <group ref={head} position={[0, 0.27, 0.2]}>
        <mesh scale={[0.075, 0.068, 0.07]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
          {fur}
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.042, 0.06, -0.01]} rotation={[0, 0, -s * 0.35]} castShadow>
              <coneGeometry args={[0.024, 0.05, 4]} />
              {fur}
            </mesh>
            <mesh position={[s * 0.028, 0.012, 0.06]}>
              <sphereGeometry args={[0.011, 10, 8]} />
              <meshBasicMaterial color="#c9e86a" toneMapped={false} />
            </mesh>
            <mesh position={[s * 0.028, 0.012, 0.069]} scale={[0.35, 1, 0.3]}>
              <sphereGeometry args={[0.008, 8, 6]} />
              <meshBasicMaterial color="#000000" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.012, 0.07]}>
          <sphereGeometry args={[0.008, 8, 6]} />
          <meshStandardMaterial color="#c98a8a" />
        </mesh>
      </group>
      {/* Legs: pivot at the hip/shoulder so they can swing */}
      {[
        [-0.055, 0.12],
        [0.055, 0.12],
        [-0.055, -0.12],
        [0.055, -0.12],
      ].map(([x, z], i) => (
        <group
          key={i}
          position={[x, 0.15, z]}
          ref={(el) => {
            legs.current[i] = el;
          }}
        >
          <mesh position={[0, -0.075, 0]} castShadow>
            <capsuleGeometry args={[0.018, 0.11, 4, 8]} />
            {fur}
          </mesh>
        </group>
      ))}
      {/* Tail: a chain of segments that curls */}
      <group ref={tail} position={[0, 0.2, -0.2]}>
        <TailSegment depth={0} />
      </group>
    </group>
  );
}

function TailSegment({ depth }: { depth: number }) {
  if (depth >= 5) return null;
  return (
    <group rotation-x={-0.35}>
      <mesh position={[0, 0, -0.03]} rotation-x={Math.PI / 2} castShadow>
        <capsuleGeometry args={[0.014 - depth * 0.0015, 0.04, 4, 6]} />
        <meshStandardMaterial color={FUR} roughness={0.9} />
      </mesh>
      <group position={[0, 0, -0.06]}>
        <TailSegment depth={depth + 1} />
      </group>
    </group>
  );
}

/**
 * The room's cat. It sits a while, then wanders to another favourite spot (by the
 * chess rug, the desk, the window's light, the music wall…), and now and then hops
 * onto the bed for a nap. Click it (in the overview) to pet it: it purrs and hearts
 * float up.
 */
export function RoomCat() {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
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
    stride: 0,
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
      b.stride += step * 22;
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
    const walking = b.phase === "walk";
    const napping = b.phase === "nap";
    const swing = reducedMotion ? 0 : Math.sin(b.stride);
    legs.current.forEach((leg, i) => {
      if (!leg) return;
      const phase = i === 0 || i === 3 ? 1 : -1; // diagonal pairs move together
      leg.rotation.x = walking ? swing * 0.5 * phase : 0;
      leg.visible = !napping;
    });
    if (body.current) {
      // Sitting: back end down. Napping: lying flat and curled.
      const sit = b.phase === "sit" ? 1 : 0;
      body.current.rotation.x = THREE.MathUtils.damp(body.current.rotation.x, -0.45 * sit, 6, delta);
      body.current.position.y = THREE.MathUtils.damp(body.current.position.y, napping ? -0.11 : sit * 0.02, 6, delta);
      body.current.rotation.z = napping ? 0.25 : 0;
      body.current.scale.y = napping ? 1 + Math.sin(t * 1.6) * 0.03 : 1; // breathing
    }
    if (head.current) {
      head.current.rotation.x = napping ? 0.6 : b.purr > 0 ? -0.25 + Math.sin(t * 9) * 0.05 : Math.sin(t * 0.7) * 0.08;
      head.current.rotation.y = napping ? 0.9 : walking ? 0 : Math.sin(t * 0.4) * 0.5;
    }
    if (tail.current && !reducedMotion) {
      tail.current.rotation.y = napping ? 1.4 : Math.sin(t * (b.purr > 0 ? 6 : walking ? 3 : 1.3)) * 0.5;
      tail.current.rotation.x = walking ? 0.6 : napping ? -0.9 : 0.2;
    }
  });

  return (
    <group ref={root} onClick={pet} {...handlers}>
      <CatBody legs={legs} tail={tail} head={head} body={body} />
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
