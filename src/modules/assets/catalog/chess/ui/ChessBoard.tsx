"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { createCanvasTexture, drawWoodGrain, isTap, palette } from "@/shared/three";
import { BOARD, BOARD_SCALE, FRAME, SQUARE, SURFACE_Y, localToSquare, squareToLocal, type Square } from "../lib/board";
import type { BoardFinish } from "../lib/themes";
import { cloneBoard, useChessModel } from "./useChessResources";

interface ChessBoardProps {
  active: boolean;
  /** Square the currently selected piece stands on (highlighted). */
  selectedSquare: Square | null;
  /** Legal destinations for the selected piece (dots; rings on captures). */
  targets?: { square: Square; capture: boolean }[];
  /** King in check (red square). */
  checkSquare?: Square | null;
  onSquareClick: (square: Square) => void;
  /** Board drawn in code for a theme; `null` = the model's marble board. */
  finish: BoardFinish | null;
}

/** Board textures, painted once per theme and shared. */
const boardTextures = new Map<BoardFinish, { squares: THREE.Texture; frame: THREE.Texture }>();
function textures(finish: BoardFinish) {
  let t = boardTextures.get(finish);
  if (t) return t;
  const size = 1024;
  const cell = size / 8;
  const squares = createCanvasTexture(size, size, (ctx) => {
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const dark = (file + rank) % 2 === 0; // a1 is dark
        const [x, y] = [file * cell, (7 - rank) * cell];
        const base = dark ? finish.dark : finish.light;
        const grain = dark ? finish.darkGrain : finish.lightGrain;
        if (grain) drawWoodGrain(ctx, x, y, cell, cell, { base, grain, seed: 11 + rank * 8 + file, density: 26, vertical: (file + rank) % 2 === 1 });
        else {
          ctx.fillStyle = base;
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  });
  const frame = createCanvasTexture(512, 512, (ctx) => {
    if (finish.frameGrain) drawWoodGrain(ctx, 0, 0, 512, 512, { base: finish.frame, grain: finish.frameGrain, seed: 7, density: 34 });
    else {
      ctx.fillStyle = finish.frame;
      ctx.fillRect(0, 0, 512, 512);
    }
  });
  t = { squares, frame };
  boardTextures.set(finish, t);
  return t;
}

/** A wooden or vinyl board the same size as the marble one. */
function PaintedBoard({ finish }: { finish: BoardFinish }) {
  const { squares, frame } = textures(finish);
  const outer = BOARD + FRAME * 2;
  const height = SURFACE_Y - 0.0004;
  return (
    <group>
      <RoundedBox args={[outer, height, outer]} radius={0.003} smoothness={3} position-y={height / 2} castShadow receiveShadow raycast={() => null}>
        <meshPhysicalMaterial map={frame} roughness={finish.roughness} clearcoat={0.4} clearcoatRoughness={0.3} />
      </RoundedBox>
      <mesh rotation-x={-Math.PI / 2} position-y={SURFACE_Y - 0.0002} receiveShadow raycast={() => null}>
        <planeGeometry args={[BOARD, BOARD]} />
        <meshPhysicalMaterial map={squares} roughness={finish.roughness} clearcoat={0.35} clearcoatRoughness={0.3} />
      </mesh>
    </group>
  );
}

/** The marble board from chess-set.glb, or a painted one for other themes. Converts clicks on the surface into board squares. */
export function ChessBoard({ active, selectedSquare, targets = [], checkSquare = null, onSquareClick, finish }: ChessBoardProps) {
  const ref = useRef<THREE.Group>(null);
  const [hoveredSquare, setHoveredSquare] = useState<Square | null>(null);
  const { board } = useChessModel();
  const model = useMemo(() => cloneBoard(board), [board]);
  useEffect(
    () => () =>
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) ((child as THREE.Mesh).material as THREE.Material).dispose();
      }),
    [model],
  );

  const toSquare = (event: ThreeEvent<PointerEvent | MouseEvent>) => {
    const local = ref.current!.worldToLocal(event.point.clone());
    return localToSquare(local.x, local.z);
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!active || !isTap(event)) return;
    event.stopPropagation();
    const square = toSquare(event);
    if (square) onSquareClick(square);
  };

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    if (!active || !selectedSquare) return;
    const square = toSquare(event);
    if (square?.file !== hoveredSquare?.file || square?.rank !== hoveredSquare?.rank) setHoveredSquare(square);
  };

  return (
    <group ref={ref}>
      {finish ? (
        <PaintedBoard finish={finish} />
      ) : (
        // Modelled with white on -Z; turned so white sits on +Z like the rest of the set.
        <group scale={BOARD_SCALE} rotation-y={Math.PI}>
          <primitive object={model} dispose={null} />
        </group>
      )}

      {/* Invisible click surface over the 64 squares. */}
      <mesh
        rotation-x={-Math.PI / 2}
        position-y={SURFACE_Y}
        userData={{ noCollide: true }}
        onClick={handleClick}
        onPointerMove={handleMove}
        onPointerLeave={() => setHoveredSquare(null)}
      >
        <planeGeometry args={[BOARD, BOARD]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {checkSquare && <SquareHighlight square={checkSquare} color="#e5383b" opacity={0.55} />}
      {selectedSquare && <SquareHighlight square={selectedSquare} color={palette.selection} opacity={0.45} />}
      {active && targets.map((t) => <TargetMarker key={`${t.square.file}${t.square.rank}`} square={t.square} capture={t.capture} />)}
      {active && selectedSquare && hoveredSquare && (
        <SquareHighlight square={hoveredSquare} color="#ffffff" opacity={0.28} />
      )}
    </group>
  );
}

function SquareHighlight({ square, color, opacity }: { square: Square; color: string; opacity: number }) {
  const [x, y, z] = squareToLocal(square);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, y + 0.0006, z]} raycast={() => null}>
      <planeGeometry args={[SQUARE * 0.94, SQUARE * 0.94]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

/** A legal destination: a dot on an empty square, a ring around a piece you can take. */
function TargetMarker({ square, capture }: { square: Square; capture: boolean }) {
  const [x, y, z] = squareToLocal(square);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, y + 0.0008, z]} raycast={() => null}>
      {capture ? <ringGeometry args={[SQUARE * 0.38, SQUARE * 0.46, 32]} /> : <circleGeometry args={[SQUARE * 0.14, 24]} />}
      <meshBasicMaterial color="#1f6feb" transparent opacity={capture ? 0.6 : 0.5} depthWrite={false} />
    </mesh>
  );
}
