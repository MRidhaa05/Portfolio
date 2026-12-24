"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { useDisposable, useReducedMotion } from "@/shared/three";
import { createCableGeometry, createClothGeometry, createClothTexture, createEdgeGeometry, createRainbowTexture } from "../lib/deskMat";

/** Desk mat size (metres): one wide cloth mat under both the keyboard and the mouse. */
export const DESK_MAT = { width: 0.96, depth: 0.34, thickness: 0.003 } as const;

const CORNER = 0.012;
/** The light strip's thickness (radius). */
const STRIP = 0.0021;
/** The control box, clipped over the left end near the back. */
const BOX = { width: 0.024, height: 0.012, depth: 0.05 } as const;
const BOX_AT = { x: -DESK_MAT.width / 2, z: -DESK_MAT.depth / 2 + 0.05 } as const;

/** Out of the back of the box, along the desk and over its back edge (mat space). */
const cablePath = (back: number): [number, number, number][] => {
  const { x } = BOX_AT;
  const z = BOX_AT.z - BOX.depth / 2;
  return [[x, 0.006, z + 0.004], [x, 0.004, z - 0.02], [x + 0.012, 0.002, z - 0.08], [x + 0.05, 0.002, z - 0.2], [x + 0.055, 0.002, back + 0.03], [x + 0.055, 0.001, back + 0.004], [x + 0.055, -0.05, back - 0.002]];
};

/**
 * Wide black cloth desk mat with a thin RGB strip all round its edge, and the little box
 * that controls it. Origin = centre of its underside. `back` = the desk's back edge (mat space).
 */
export function DeskMat({ back }: { back: number }) {
  const { width, depth, thickness } = DESK_MAT;
  const cloth = useDisposable(() => createClothGeometry(width, depth, CORNER));
  const weave = useDisposable(createClothTexture);
  const edge = useDisposable(() => createEdgeGeometry(width, depth, CORNER, STRIP));
  const rainbow = useDisposable(createRainbowTexture);
  const cable = useDisposable(() => createCableGeometry(cablePath(back), 0.0018));
  const reduced = useReducedMotion();
  const strip = useRef<THREE.Mesh>(null);
  // The colours drift slowly along the mat.
  useFrame(({ clock }) => {
    const map = (strip.current?.material as THREE.MeshBasicMaterial | undefined)?.map;
    if (map && !reduced) map.offset.x = (clock.elapsedTime * 0.04) % 1;
  });
  return (
    <group>
      <mesh geometry={cloth} position-y={thickness} receiveShadow>
        <meshStandardMaterial map={weave} roughness={0.95} />
      </mesh>
      <mesh ref={strip} geometry={edge} position-y={STRIP}>
        <meshBasicMaterial map={rainbow} toneMapped={false} />
      </mesh>
      <group position={[BOX_AT.x, 0, BOX_AT.z]}>
        <RoundedBox args={[BOX.width, BOX.height, BOX.depth]} radius={0.003} position-y={BOX.height / 2} castShadow>
          <meshStandardMaterial color="#141416" roughness={0.55} />
        </RoundedBox>
        <mesh position={[0, BOX.height + 0.0003, 0.008]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.0045, 20]} />
          <meshStandardMaterial color="#2c2d31" roughness={0.4} />
        </mesh>
      </group>
      <mesh geometry={cable}>
        <meshStandardMaterial color="#141416" roughness={0.55} />
      </mesh>
    </group>
  );
}
