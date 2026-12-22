"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { isTap, useHoverCursor, type Vec3 } from "@/shared/three";
import { PIECE_SCALE, type ChessPiece as Piece } from "../lib/board";
import type { PieceFinish } from "../lib/themes";
import { clonePiece, setPieceLook, type PieceTemplate } from "./useChessResources";

interface ChessPieceProps {
  piece: Piece;
  template: PieceTemplate;
  /** Theme finish for this side (`null` = the model's own marble). */
  finish: PieceFinish | null;
  target: Vec3;
  active: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
}

const { damp, clamp, smoothstep, lerp } = THREE.MathUtils;

/** Set on a piece's `userData` while a hand carries it (seconds, performance clock). */
export interface PieceCarry {
  start: number;
  duration: number;
  from: THREE.Vector3;
}

/** How high a carried piece is lifted off the board (metres). */
const CARRY_LIFT = 0.045;

/** Name of a piece's group, so the set can find it (e.g. for the avatar's hand). */
export const pieceObjectName = (id: string) => `chess-piece:${id}`;

/** A single piece that glides (with a little hop) to wherever the game state puts it. */
export function ChessPiece({ piece, template, finish, target, active, selected, onSelect }: ChessPieceProps) {
  const ref = useRef<THREE.Group>(null);
  // Changes only when a pawn is promoted (new model) or the theme changes.
  const model = useMemo(() => clonePiece(template, finish), [template, finish]);
  useEffect(() => () => model.materials.forEach((m) => m.dispose()), [model]);
  const [initialPosition] = useState(target);
  const playable = active && piece.square !== null;
  const { hovered, handlers } = useHoverCursor(playable);

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const now = performance.now() / 1000;
    const [x, y, z] = target;
    // A hand is on its way to pick this piece up: settle onto the board and wait for it.
    if ((group.userData.holdUntil ?? 0) > now) {
      group.position.y = damp(group.position.y, group.userData.restY ?? group.position.y, 14, delta);
      return;
    }
    // Carried by a hand: lift straight up, move across, set straight down.
    const carry = group.userData.carry as PieceCarry | undefined;
    if (carry && now < carry.start + carry.duration) {
      const p = clamp((now - carry.start) / carry.duration, 0, 1);
      const across = smoothstep(p, 0.2, 0.8);
      const lift = smoothstep(p, 0, 0.25) - smoothstep(p, 0.75, 1);
      group.position.set(lerp(carry.from.x, x, across), lerp(carry.from.y, y, p) + lift * CARRY_LIFT, lerp(carry.from.z, z, across));
      return;
    }
    const travel = Math.hypot(x - group.position.x, z - group.position.z);
    const lift = (selected ? 0.018 : 0) + Math.min(travel * 0.6, 0.04);
    group.position.x = damp(group.position.x, x, 9, delta);
    group.position.z = damp(group.position.z, z, 9, delta);
    group.position.y = damp(group.position.y, y + lift, 14, delta);
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!active || !isTap(event)) return; // inactive: let the click bubble up to the scene
    event.stopPropagation();
    if (piece.square) onSelect(piece.id);
  };

  const look = selected ? "selected" : hovered ? "hover" : "idle";
  useEffect(() => setPieceLook(model.materials, look), [model, look]);

  const height = template.height * PIECE_SCALE;
  const radius = template.radius * PIECE_SCALE;

  return (
    <group ref={ref} name={pieceObjectName(piece.id)} position={initialPosition}>
      {/* The model is turned to face across the board from its own side, as it was modelled. */}
      <group scale={PIECE_SCALE} rotation-y={Math.PI}>
        <primitive object={model.object} dispose={null} />
      </group>
      {/* Simple hit-cylinder: clicks and hovers test this, not the detailed model. */}
      <mesh position-y={height / 2} userData={{ noCollide: true }} onClick={handleClick} {...handlers}>
        <cylinderGeometry args={[radius * 0.85, radius, height, 12]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}
