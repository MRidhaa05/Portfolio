"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import { useDisposable } from "@/shared/three";
import { createLeafGeometry, leafCurve, NOTEBOOK, RISE, shapeLeaf } from "../lib/book";

/** What the notebook looks like right now. Whoever moves it changes this every frame. */
export interface NotebookState {
  /** 0 = closed, 1 = lying open. */
  open: number;
  /** A page on its way over: 0 = still on the right, 1 = landed on the left; null = none. */
  turn: number | null;
  /** Share of the pages that lie on the left (0–1). */
  done: number;
  /** The pages you see, and the two sides of the one that's turning. */
  faces: Record<"left" | "right" | "front" | "back", THREE.Texture>;
}

const COVER = "#0d0d0f";
const PAPER = "#efe8da";
const { cover: C, pages: T, width: W, length: L, page } = NOTEBOOK;
/** A bare block would vanish at the first and last page. */
const THIN = 0.0012;

/** A black notebook that opens and whose pages turn. See lib/book.ts for its space. */
export function Notebook({ state, cover }: { state: RefObject<NotebookState>; cover: THREE.Texture }) {
  const front = useDisposable(() => createLeafGeometry(false));
  const back = useDisposable(() => createLeafGeometry(true));
  const rightHalf = useRef<THREE.Group>(null);
  const leftHalf = useRef<THREE.Group>(null);
  const spine = useRef<THREE.Group>(null);
  const blocks = useRef<Partial<Record<"left" | "right", THREE.Mesh | null>>>({});
  const faces = useRef<Partial<Record<keyof NotebookState["faces"], THREE.Mesh | null>>>({});

  useFrame(() => {
    const { open, turn, done, faces: maps } = state.current;
    if (!rightHalf.current || !leftHalf.current || !spine.current) return;
    const hinge = T * (1 - open);
    const angle = THREE.MathUtils.lerp(Math.PI, RISE, open);
    rightHalf.current.rotation.y = -RISE * open;
    leftHalf.current.rotation.y = angle;
    leftHalf.current.position.z = hinge;
    spine.current.rotation.y = angle / 2;
    spine.current.position.z = hinge / 2;

    const left = THREE.MathUtils.clamp(T * done, THIN, T - THIN);
    const { left: l, right: r } = blocks.current;
    if (l && r) {
      l.scale.z = left;
      l.position.z = left / 2;
      r.scale.z = T - left;
      r.position.z = (T - left) / 2;
    }
    for (const key of ["left", "right", "front", "back"] as const) {
      const mesh = faces.current[key];
      if (!mesh) continue;
      (mesh.material as THREE.MeshStandardMaterial).map = maps[key];
      if (key === "left") mesh.position.z = left + 0.0003;
      else if (key === "right") mesh.position.z = T - left + 0.0003;
      else mesh.visible = turn !== null;
    }
    if (turn !== null) {
      const curve = leafCurve(turn, done);
      shapeLeaf(front, curve, false);
      shapeLeaf(back, curve, true);
    }
  });

  const board = <meshStandardMaterial color={COVER} roughness={0.55} />;
  const half = (side: "left" | "right") => {
    const s = side === "left" ? -1 : 1;
    return (
      <>
        <mesh position={[(s * W) / 2, 0, -C / 2]} castShadow receiveShadow>
          <boxGeometry args={[W, L, C]} />
          {board}
        </mesh>
        <mesh ref={(m) => void (blocks.current[side] = m)} position-x={(s * page.width) / 2}>
          <boxGeometry args={[page.width, page.length, 1]} />
          <meshStandardMaterial color={PAPER} roughness={0.9} />
        </mesh>
        <mesh ref={(m) => void (faces.current[side] = m)} position-x={(s * page.width) / 2} receiveShadow>
          <planeGeometry args={[page.width, page.length]} />
          <meshStandardMaterial map={cover} roughness={0.9} />
        </mesh>
      </>
    );
  };

  return (
    <group>
      <group ref={rightHalf}>{half("right")}</group>
      <group ref={leftHalf}>
        {half("left")}
        {/* The front cover's artwork, on the outside */}
        <mesh position={[-W / 2, 0, -C - 0.0003]} rotation-y={Math.PI}>
          <planeGeometry args={[W - 0.003, L - 0.003]} />
          <meshStandardMaterial map={cover} roughness={0.5} />
        </mesh>
      </group>
      <group ref={spine}>
        <mesh position-z={-C / 2} castShadow>
          <boxGeometry args={[T + C * 2, L, C]} />
          {board}
        </mesh>
      </group>
      {/* The page being turned: one thin sheet per side */}
      {([["front", front], ["back", back]] as const).map(([key, geometry]) => (
        <mesh key={key} ref={(m) => void (faces.current[key] = m)} geometry={geometry} frustumCulled={false} receiveShadow>
          <meshStandardMaterial map={cover} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
