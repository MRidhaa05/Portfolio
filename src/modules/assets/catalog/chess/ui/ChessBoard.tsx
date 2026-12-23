"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { palette, useDisposable } from "@/shared/three";
import { BOARD, BOARD_SCALE, FRAME, SQUARE, SURFACE_Y, squareToLocal } from "../lib/board";
import type { BoardLook } from "../lib/looks";
import { paintBoard } from "../lib/paintBoard";
import { cloneBoard, plainTexture } from "./useChessResources";

interface ChessBoardProps {
  look: BoardLook;
  /** The marble board from the model. */
  model: THREE.Object3D;
  coordinates: boolean;
  flipped: boolean;
  /** It's your move. */
  live: boolean;
  selected: number | null;
  /** Where the selected piece may go (dots; rings on captures). */
  targets: { square: number; capture: boolean }[];
  /** From and to of the last move. */
  last: number[];
  /** King in check. */
  check: number | null;
  hint: number[];
  stars: number[];
  /** Squares that win King of the Hill. */
  hill: number[];
  cursor: number | null;
  /** Square under the mouse. */
  hovered: number | null;
}

const OUTER = BOARD + FRAME * 2;

/** The board and everything lit up on it. */
export function ChessBoard({ look, model, coordinates, flipped, live, selected, targets, last, check, hint, stars, hill, cursor, hovered }: ChessBoardProps) {
  return (
    <group>
      {look.surface === "model" ? <MarbleBoard board={model} /> : <PaintedBoard key={`${look.id}${coordinates}${flipped}`} look={look} coordinates={coordinates} flipped={flipped} />}

      {hill.map((s) => <Lit key={`hill${s}`} square={s} flipped={flipped} color="#ffb13d" opacity={0.22} />)}
      {last.map((s) => <Lit key={`last${s}`} square={s} flipped={flipped} color="#f5b942" opacity={0.42} />)}
      {hint.map((s) => <Lit key={`hint${s}`} square={s} flipped={flipped} color="#2aa9f5" opacity={0.6} />)}
      {check !== null && <Lit square={check} flipped={flipped} color="#e5383b" opacity={0.62} />}
      {selected !== null && <Lit square={selected} flipped={flipped} color={palette.selection} opacity={0.5} />}
      {live && selected !== null && hovered !== null && <Lit square={hovered} flipped={flipped} color="#ffffff" opacity={0.28} />}
      {live && targets.map((t) => <Target key={t.square} square={t.square} capture={t.capture} flipped={flipped} />)}
      {cursor !== null && <Cursor square={cursor} flipped={flipped} />}
      {stars.map((s) => <Star key={s} square={s} flipped={flipped} />)}
    </group>
  );
}

/** Modelled with white on -Z; turned so white sits on +Z like the rest. */
function MarbleBoard({ board }: { board: THREE.Object3D }) {
  const copy = useMemo(() => cloneBoard(board), [board]);
  useEffect(
    () => () =>
      copy.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) ((child as THREE.Mesh).material as THREE.Material).dispose();
      }),
    [copy],
  );
  return (
    <group scale={BOARD_SCALE} rotation-y={Math.PI}>
      <primitive object={copy} dispose={null} />
    </group>
  );
}

/** A board drawn in code, the same size as the marble one. */
function PaintedBoard({ look, coordinates, flipped }: { look: BoardLook; coordinates: boolean; flipped: boolean }) {
  const top = useDisposable(() => paintBoard(look, coordinates, flipped));
  const height = SURFACE_Y - 0.0004;
  const neon = look.surface === "neon";
  const finish = { roughness: look.roughness, metalness: look.metalness ?? 0, clearcoat: Math.max(look.gloss, 0.05), clearcoatRoughness: 0.25 };
  return (
    <group>
      <RoundedBox args={[OUTER, height, OUTER]} radius={0.003} smoothness={3} position-y={height / 2} castShadow receiveShadow raycast={() => null}>
        <meshPhysicalMaterial map={plainTexture()} color={look.frame} {...finish} />
      </RoundedBox>
      <mesh rotation-x={-Math.PI / 2} position-y={SURFACE_Y - 0.0002} receiveShadow raycast={() => null}>
        <planeGeometry args={[OUTER - 0.004, OUTER - 0.004]} />
        <meshPhysicalMaterial map={top} {...finish} {...(neon ? { emissive: "#ffffff", emissiveMap: top, emissiveIntensity: 0.9 } : {})} />
      </mesh>
    </group>
  );
}

const flat = -Math.PI / 2;

function Lit({ square, flipped, color, opacity }: { square: number; flipped: boolean; color: string; opacity: number }) {
  const [x, y, z] = squareToLocal(square, flipped);
  return (
    <mesh rotation-x={flat} position={[x, y + 0.0005, z]} raycast={() => null}>
      <planeGeometry args={[SQUARE * 0.98, SQUARE * 0.98]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** A legal destination: a dot on an empty square, a ring around a piece you can take. */
function Target({ square, capture, flipped }: { square: number; capture: boolean; flipped: boolean }) {
  const [x, y, z] = squareToLocal(square, flipped);
  return (
    // Seen through whatever stands in front of it, or you could miss a move.
    <mesh rotation-x={flat} position={[x, y + 0.0009, z]} raycast={() => null} renderOrder={2}>
      {capture ? <ringGeometry args={[SQUARE * 0.39, SQUARE * 0.47, 36]} /> : <circleGeometry args={[SQUARE * 0.15, 24]} />}
      <meshBasicMaterial color="#ff9d1c" transparent opacity={0.8} depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Cursor({ square, flipped }: { square: number; flipped: boolean }) {
  const [x, y, z] = squareToLocal(square, flipped);
  return (
    <mesh rotation-x={flat} rotation-z={Math.PI / 4} position={[x, y + 0.0011, z]} raycast={() => null}>
      <ringGeometry args={[SQUARE * 0.6, SQUARE * 0.7, 4]} />
      <meshBasicMaterial color="#2aa9f5" transparent opacity={0.95} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

const STAR = new THREE.Shape(
  Array.from({ length: 10 }, (_, i) => {
    const r = SQUARE * (i % 2 ? 0.14 : 0.32);
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  }),
);

/** Somewhere to go, in a lesson. */
function Star({ square, flipped }: { square: number; flipped: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const [x, y, z] = squareToLocal(square, flipped);
  useFrame(({ clock }) => ref.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.08));
  return (
    <mesh ref={ref} rotation-x={flat} position={[x, y + 0.001, z]} raycast={() => null}>
      <shapeGeometry args={[STAR]} />
      <meshBasicMaterial color="#ffb13d" transparent opacity={0.95} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
