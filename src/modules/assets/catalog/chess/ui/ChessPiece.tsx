"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Vec3 } from "@/shared/three";
import type { ChessPiece as Piece } from "../lib/board";
import type { PieceFinish } from "../lib/looks";
import { clonePiece, setPieceState, type PieceTemplate } from "./useChessResources";

interface ChessPieceProps {
  piece: Piece;
  template: PieceTemplate;
  finish: PieceFinish | null;
  target: Vec3;
  /** Which way it faces (radians). */
  yaw: number;
  /** The mouse is over it and it's yours to move. */
  hovered: boolean;
  selected: boolean;
}

const { damp } = THREE.MathUtils;

/** Name of a piece's group, so the set can find it (e.g. for the avatar's hand). */
export const pieceObjectName = (id: string) => `chess-piece:${id}`;

/** Written on a piece's group by whoever is moving it. */
export interface PieceDrive {
  /** In your character's hand (or just put down by it): the hand decides where it is. */
  held?: boolean;
  /** Being dragged: follow this point. */
  drag?: THREE.Vector3 | null;
}

/** A single piece that glides (with a little hop) to wherever the game puts it. */
export function ChessPiece({ piece, template, finish, target, yaw, hovered, selected }: ChessPieceProps) {
  const ref = useRef<THREE.Group>(null);
  // Changes only when a pawn is promoted (new shape) or you pick another look.
  const model = useMemo(() => clonePiece(piece.color, template, finish), [piece.color, template, finish]);
  useEffect(() => () => model.materials.forEach((m) => m.dispose()), [model]);
  const [initialPosition] = useState(target);

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const drive = group.userData as PieceDrive;
    if (drive.held) return;
    const [x, y, z] = target;
    const { position } = group;
    if (drive.drag) {
      position.x = damp(position.x, drive.drag.x, 28, delta);
      position.z = damp(position.z, drive.drag.z, 28, delta);
      position.y = damp(position.y, y + 0.03, 16, delta);
      return;
    }
    const travel = Math.hypot(x - position.x, z - position.z);
    // Hop high enough to clear the others on the way.
    const lift = (selected ? 0.012 : 0) + Math.min(travel * 1.2, 0.07);
    position.x = damp(position.x, x, 9, delta);
    position.z = damp(position.z, z, 9, delta);
    position.y = damp(position.y, y + lift, 14, delta);
  });

  const state = selected ? "selected" : hovered ? "hover" : "idle";
  useEffect(() => setPieceState(model.materials, state, finish?.glow), [model, state, finish]);

  return (
    <group ref={ref} name={pieceObjectName(piece.id)} position={initialPosition}>
      <group rotation-y={yaw}>
        <primitive object={model.object} dispose={null} />
      </group>
    </group>
  );
}
