"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { lampSwitch } from "@/modules/assets";
import { useReducedMotion } from "@/shared/three";
import { CEILING, DOWNLIGHT_BEAMS } from "../config/ceiling";
import { roomLayout } from "../config/layout";
import { ROOM } from "../config/room";
import { ambience, stepAmbience } from "../lib/ambience";
import { useEnvironmentStore } from "../model/environment.store";

/** Seconds-ish for a time-of-day change to settle. */
const BLEND_RATE = 1.6;

/**
 * Daylight that follows the time of day (set from the system menu): the sun — or
 * the moon at night — shines in through the window and casts a light patch on the
 * floor, plus a sky fill, an interior key light, reflections from local
 * light-formers, and lamps that switch on at night. Everything blends
 * smoothly (see `lib/ambience.ts`); no external HDR downloads.
 */
export function RoomLighting() {
  const reducedMotion = useReducedMotion();
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);

  // The sun's shadow map redraws the whole room. Refreshing it every other frame (30×
  // a second at 60 fps) looks the same — the avatar is the only thing that moves fast.
  const shadowFrame = useRef(0);
  useFrame(({ gl }) => {
    gl.shadowMap.autoUpdate = false;
    if (shadowFrame.current++ % 2 === 0) gl.shadowMap.needsUpdate = true;
  });

  useFrame(({ scene }, delta) => {
    const { time } = useEnvironmentStore.getState();
    stepAmbience(time, reducedMotion ? 1 : 1 - Math.exp(-BLEND_RATE * Math.min(delta, 0.1)));
    const a = ambience;
    if (hemi.current) {
      hemi.current.color.copy(a.hemiSky);
      hemi.current.groundColor.copy(a.hemiGround);
      hemi.current.intensity = a.hemiIntensity;
    }
    if (sun.current) {
      sun.current.position.copy(a.sunPosition);
      sun.current.color.copy(a.sunColor);
      sun.current.intensity = a.sunIntensity;
    }
    if (key.current) {
      key.current.color.copy(a.keyColor);
      key.current.intensity = a.keyIntensity;
    }
    if (scene.background instanceof THREE.Color) scene.background.copy(a.background);
    if (scene.fog) scene.fog.color.copy(a.background);
    scene.environmentIntensity = a.environment;
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={["#fdfbf7", "#cbbfae", 1.25]} />
      <directionalLight
        ref={sun}
        position={[5.5, 5.2, -13]}
        intensity={3.2}
        color="#fff4e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        // Big enough to cover the whole room from every sun/moon position.
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-far={45}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight ref={key} position={[4, 9, 9]} intensity={1.1} color="#ffffff" />
      <EveningLights />
      {/*
        The room has no ceiling in the overview (you look in from above), so a low sun
        would shine over the back wall and light the front half of the floor. This
        invisible roof only casts shadows: daylight gets in through the window, as in
        a real room.
      */}
      <mesh position={[0, ROOM.height + 0.05, 0]} rotation-x={-Math.PI / 2} castShadow raycast={() => null}>
        <planeGeometry args={[ROOM.width + 1, ROOM.depth + 1]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.2} position={[3.1, 1.7, -7]} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
        <Lightformer form="rect" intensity={0.4} position={[0, 2, 10]} rotation-y={Math.PI} scale={[12, 3, 1]} />
      </Environment>
    </>
  );
}

interface LampLight {
  position: [number, number, number];
  /** Full brightness (candela) and reach (metres). */
  intensity: number;
  distance: number;
  color: string;
  /** What switches it on: lamps and ceiling lights at night, the monitor from sunset. */
  group: "lamps" | "ceiling" | "screen";
}

/**
 * Warm lights that switch on as it gets dark: the floor lamp and the bedside lamp
 * (found in the layout), and the ceiling lights. Always mounted (at 0 during the
 * day) so changing the time never recompiles shaders.
 */
function EveningLights() {
  const lights = useMemo<LampLight[]>(() => {
    const at = (id: string, lift: number): [number, number, number] | null => {
      const item = roomLayout.find((i) => i.id === id);
      return item ? [item.position[0], item.position[1] + lift, item.position[2]] : null;
    };
    const list: LampLight[] = [];
    const floorLamp = at("floor-lamp", 1.45);
    if (floorLamp) list.push({ position: floorLamp, intensity: 4.2, distance: 7, color: "#ffc98a", group: "lamps" });
    const bedside = at("nightstand", 0.9);
    if (bedside) list.push({ position: bedside, intensity: 2.2, distance: 4.5, color: "#ffcf96", group: "lamps" });
    // The monitor's cool glow on the desk and the wall behind it (its centre, a little in front).
    const monitor = at("desk", 1.1);
    if (monitor) list.push({ position: [monitor[0] - 0.06, monitor[1], monitor[2] + 0.1], intensity: 1.6, distance: 2.6, color: "#b9d4ff", group: "screen" });
    // The ring in the middle of the ceiling fills the whole room.
    list.push({ position: [0, CEILING.ring.height - 0.2, 0], intensity: 9, distance: 12, color: "#ffe6c4", group: "ceiling" });
    return list;
  }, []);
  const refs = useRef<(THREE.PointLight | null)[]>([]);
  const beams = useRef<(THREE.SpotLight | null)[]>([]);

  useFrame(() => {
    lampSwitch.level = ambience.lamps; // the lamps' shades
    DOWNLIGHT_BEAMS.forEach((beam, i) => {
      const spot = beams.current[i];
      if (spot) spot.intensity = beam.intensity * ambience.ceiling;
    });
    lights.forEach((light, i) => {
      const point = refs.current[i];
      if (point) point.intensity = light.intensity * ambience[light.group];
    });
  });

  return (
    <>
      {lights.map((light, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={light.position}
          intensity={0}
          distance={light.distance}
          decay={2}
          color={light.color}
        />
      ))}
      {/* Straight down: a spot light's target is the origin of its own group, on the floor. */}
      {DOWNLIGHT_BEAMS.map(({ position }, i) => (
        <group key={i} position={position}>
          <spotLight
            ref={(el) => {
              beams.current[i] = el;
              if (el?.parent) el.parent.add(el.target);
            }}
            position={[0, ROOM.height - CEILING.drop, 0]}
            intensity={0}
            angle={1.05}
            penumbra={1}
            distance={7}
            decay={2}
            color="#ffdfb4"
          />
        </group>
      ))}
    </>
  );
}
