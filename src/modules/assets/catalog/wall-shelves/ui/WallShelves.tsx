"use client";

import { palette, useDisposable } from "@/shared/three";
import { Walnut } from "../../../lib/walnut";
import { createBoard, createBrackets } from "../lib/geometry";
import { createPicture } from "../lib/picture";
import { createBeads, createBooks, createBrass } from "../lib/things";

/** A walnut shelf on steel brackets, with prayer beads and books. Origin = on the floor against the wall, facing +Z. */
export function WallShelves() {
  const board = useDisposable(createBoard);
  const brackets = useDisposable(createBrackets);
  const books = useDisposable(createBooks);
  const beads = useDisposable(createBeads);
  const brass = useDisposable(createBrass);
  const picture = useDisposable(createPicture);
  return (
    <group>
      <mesh geometry={board} castShadow receiveShadow>
        <Walnut />
      </mesh>
      <mesh geometry={brackets} receiveShadow>
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.6} />
      </mesh>
      <mesh geometry={books} castShadow receiveShadow>
        <meshStandardMaterial map={picture} roughness={0.72} />
      </mesh>
      <mesh geometry={beads} castShadow receiveShadow>
        <meshStandardMaterial map={picture} roughness={0.22} />
      </mesh>
      <mesh geometry={brass} castShadow receiveShadow>
        <meshStandardMaterial color="#d3ab5c" emissive="#2c1d08" roughness={0.36} metalness={0.6} />
      </mesh>
    </group>
  );
}
