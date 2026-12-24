"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import type * as THREE from "three";
import { palette, useDisposable } from "@/shared/three";
import { ambience } from "../lib/ambience";
import { roomLayout } from "../config/layout";
import { ROOM } from "../config/room";
import { createPlankTexture } from "../lib/floorTexture";

const { width, depth, height, wallThickness: t, floorThickness, window: win } = ROOM;
const halfW = width / 2;
const halfD = depth / 2;

type WallSide = "back" | "left" | "right" | "front";

/** Assets that hang on a wall (rather than stand on the floor). */
const HUNG_ASSETS = new Set(["pictureFrame", "wallTv", "wallSpeaker", "curtains", "door"]);

/** Placed items that hang on a wall, and which wall (the nearest one). */
const WALL_HUNG: { id: string; side: WallSide }[] = roomLayout
  .filter((item) => HUNG_ASSETS.has(item.asset))
  .map((item) => {
    const [x, , z] = item.position;
    const gaps: [WallSide, number][] = [
      ["back", z + halfD],
      ["front", halfD - z],
      ["left", x + halfW],
      ["right", halfW - x],
    ];
    gaps.sort((a, b) => a[1] - b[1]);
    return { id: item.id, side: gaps[0][0] };
  });

/**
 * Gives a group its own copies of its materials (so fading one poster doesn't fade
 * every poster sharing that material), set transparent at full opacity from the
 * start so fading never recompiles a shader.
 */
function ownMaterials(group: THREE.Object3D) {
  group.userData.ownMaterials = true;
  group.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.material || Array.isArray(mesh.material)) return;
    if (mesh.material.transparent) return; // already see-through (glass, screens): leave it alone
    const copy = mesh.material.clone();
    copy.transparent = true;
    mesh.material = copy;
  });
}

/** Opacity of a wall while the camera is behind it (it still casts its shadow); the roof goes fainter. */
const FADED = 0.1;
const FADED_ROOF = 0.05;

/** Eases a wall group's materials towards see-through (camera behind it) or solid. */
function fadeWall(group: THREE.Group | null, behind: boolean, delta: number, faded = FADED) {
  if (!group) return;
  group.traverse((node) => {
    const material = (node as THREE.Mesh).material as THREE.Material | undefined;
    if (!material || Array.isArray(material)) return;
    // Remember the material's own look (glass and screens are already see-through).
    material.userData.baseOpacity ??= material.opacity;
    material.userData.baseDepthWrite ??= material.depthWrite;
    if (!material.transparent) {
      material.transparent = true;
      material.needsUpdate = true;
    }
    const base = material.userData.baseOpacity as number;
    const target = base * (behind ? faded : 1);
    material.opacity += (target - material.opacity) * (1 - Math.exp(-10 * delta));
    material.depthWrite = (material.userData.baseDepthWrite as boolean) && material.opacity > base * 0.98;
  });
}

function Wall({ size, position, color = palette.wall }: { size: [number, number, number]; position: [number, number, number]; color?: string }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      {/* Transparent from the start (at full opacity), so fading never recompiles the shader */}
      <meshStandardMaterial color={color} roughness={0.95} transparent />
    </mesh>
  );
}

/** Floor slab, back + side walls (the back wall has a window opening), skirting and window frame. */
export function RoomShell() {
  // Walls between the camera and the room fade out, so you can orbit all the way
  // round and still see in (the room's open side is the front, +Z).
  const backWall = useRef<THREE.Group>(null);
  const leftWall = useRef<THREE.Group>(null);
  const rightWall = useRef<THREE.Group>(null);
  useFrame(({ camera, scene }, delta) => {
    const { x, z } = camera.position;
    const behind = { back: z < -halfD, left: x < -halfW, right: x > halfW, front: z > halfD };
    fadeWall(backWall.current, behind.back, delta);
    fadeWall(leftWall.current, behind.left, delta);
    fadeWall(rightWall.current, behind.right, delta);
    // Things hanging on a wall (curtains, the music TV and its speakers, the door) fade with it.
    for (const { id, side } of WALL_HUNG) {
      const group = scene.getObjectByName(`item:${id}`) as THREE.Group | undefined;
      if (!group) continue;
      if (!group.userData.ownMaterials) ownMaterials(group);
      fadeWall(group, behind[side], delta);
    }
  });
  const floorMap = useDisposable(() => createPlankTexture(6));
  const backZ = -halfD - t / 2;
  const leftX = -halfW - t / 2;
  const rightX = halfW + t / 2;
  const windowWidth = win.x1 - win.x0;
  const windowHeight = win.y1 - win.y0;
  const windowCenterX = (win.x0 + win.x1) / 2;

  return (
    <group>
      {/* Floor */}
      <mesh position={[0, -floorThickness / 2, 0]} receiveShadow>
        <boxGeometry args={[width, floorThickness, depth]} />
        <meshStandardMaterial map={floorMap} roughness={0.55} />
      </mesh>

      {/* Back wall, built around the window opening */}
      <group ref={backWall}>
        <Wall size={[win.x0 + halfW + t, height, t]} position={[(-halfW - t + win.x0) / 2, height / 2, backZ]} />
        <Wall size={[halfW - win.x1, height, t]} position={[(win.x1 + halfW) / 2, height / 2, backZ]} />
        <Wall size={[windowWidth, win.y0, t]} position={[windowCenterX, win.y0 / 2, backZ]} />
        <Wall size={[windowWidth, height - win.y1, t]} position={[windowCenterX, (height + win.y1) / 2, backZ]} />
        <mesh position={[0, 0.05, -halfD + 0.006]} receiveShadow>
          <boxGeometry args={[width, 0.1, 0.012]} />
          <meshStandardMaterial color={palette.skirting} roughness={0.8} transparent />
        </mesh>
      </group>

      {/* Side walls, each with its skirting board */}
      {([-1, 1] as const).map((side) => (
        <group key={side} ref={side < 0 ? leftWall : rightWall}>
          <Wall size={[t, height, depth]} position={[side < 0 ? leftX : rightX, height / 2, 0]} />
          <mesh position={[side * (halfW - 0.006), 0.05, 0]} receiveShadow>
            <boxGeometry args={[0.012, 0.1, depth]} />
            <meshStandardMaterial color={palette.skirting} roughness={0.8} transparent />
          </mesh>
        </group>
      ))}

      {/* The window frame fades with the back wall */}
      <WindowFrameFade>
        <WindowFrame x={windowCenterX} y={(win.y0 + win.y1) / 2} z={backZ} width={windowWidth} height={windowHeight} />
      </WindowFrameFade>
    </group>
  );
}

/** Fades its children with the back wall (camera behind it → see-through). */
function WindowFrameFade({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ camera }, delta) => {
    if (group.current && !group.current.userData.ownMaterials) ownMaterials(group.current);
    fadeWall(group.current, camera.position.z < -halfD, delta);
  });
  return <group ref={group}>{children}</group>;
}

function WindowFrame({ x, y, z, width, height }: { x: number; y: number; z: number; width: number; height: number }) {
  const bar = 0.04;
  const frameMaterial = <meshStandardMaterial color={palette.charcoal} roughness={0.5} metalness={0.3} />;
  return (
    <group position={[x, y, z]}>
      {/* Glass */}
      <mesh raycast={() => null}>
        <planeGeometry args={[width, height]} />
        <meshPhysicalMaterial color={palette.glass} transparent opacity={0.18} roughness={0.05} />
      </mesh>
      {/* Outer frame */}
      <mesh position={[0, height / 2 - bar / 2, 0]} castShadow>
        <boxGeometry args={[width, bar, ROOM.wallThickness + 0.02]} />
        {frameMaterial}
      </mesh>
      <mesh position={[0, -height / 2 + bar / 2, 0]} castShadow>
        <boxGeometry args={[width, bar, ROOM.wallThickness + 0.06]} />
        {frameMaterial}
      </mesh>
      <mesh position={[-width / 2 + bar / 2, 0, 0]} castShadow>
        <boxGeometry args={[bar, height, ROOM.wallThickness + 0.02]} />
        {frameMaterial}
      </mesh>
      <mesh position={[width / 2 - bar / 2, 0, 0]} castShadow>
        <boxGeometry args={[bar, height, ROOM.wallThickness + 0.02]} />
        {frameMaterial}
      </mesh>
      {/* Mullions */}
      <mesh castShadow>
        <boxGeometry args={[bar * 0.6, height, 0.03]} />
        {frameMaterial}
      </mesh>
      <mesh position-y={height * 0.12} castShadow>
        <boxGeometry args={[width, bar * 0.6, 0.03]} />
        {frameMaterial}
      </mesh>
    </group>
  );
}

/**
 * Roof (with its ceiling lights) and the front wall. Like the other walls they fade
 * to see-through while the camera is outside the room (the overview), and are solid
 * when you're inside (waking up, walking around, close-ups).
 */
export function RoomInterior() {
  const ceiling = useRef<THREE.MeshStandardMaterial>(null);
  const lamps = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const roof = useRef<THREE.Group>(null);
  const front = useRef<THREE.Group>(null);
  useFrame(({ camera }, delta) => {
    // Darker ceiling at night; the ceiling lights glow brighter when they're "on".
    if (ceiling.current) ceiling.current.emissiveIntensity = ambience.ceilingGlow;
    for (const lamp of lamps.current) if (lamp) lamp.emissiveIntensity = 0.5 + ambience.ceiling * 1.4;
    // Like the other walls: see-through while the camera is outside, solid inside.
    fadeWall(roof.current, camera.position.y > height, delta, FADED_ROOF);
    fadeWall(front.current, camera.position.z > halfD, delta);
  });
  return (
    <group>
      <group ref={roof}>
        <mesh position={[0, height + t / 2, -t / 2]} receiveShadow>
          <boxGeometry args={[width + t * 2, t, depth + t]} />
          {/* Lit mostly by itself: the room's lights all shine down, so it would look muddy. */}
          <meshStandardMaterial ref={ceiling} color="#f4f1ec" roughness={1} emissive="#e9e4dc" emissiveIntensity={0.7} transparent />
        </mesh>

      {/* Flush round ceiling light over the middle of the room, and one over the bed */}
      {[[0, -0.5], [-4.2, -1.0]].map(([x, z], i) => (
        <group key={x} position={[x, height - 0.02, z]}>
          <mesh>
            <cylinderGeometry args={[0.26, 0.28, 0.04, 40]} />
            <meshStandardMaterial
              ref={(el) => {
                lamps.current[i] = el;
              }}
              color="#fffaf0"
              emissive="#fff3dc"
              emissiveIntensity={1.4}
              transparent
            />
          </mesh>
        </group>
      ))}
      </group>
      {/* Front wall (the side the overview looks in from) */}
      <group ref={front}>
        <Wall size={[width + t * 2, height, t]} position={[0, height / 2, halfD + t / 2]} />
      </group>
    </group>
  );
}
