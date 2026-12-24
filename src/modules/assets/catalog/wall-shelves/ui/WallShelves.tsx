"use client";

import { palette, useDisposable } from "@/shared/three";
import { Walnut } from "../../../lib/walnut";
import { createBoards, createRails } from "../lib/geometry";
import { createThings, createThingsTexture } from "../lib/things";

/** Two walnut shelves on steel rails, with things from round the room. Origin = on the floor against the wall, facing +Z. */
export function WallShelves() {
  const boards = useDisposable(createBoards);
  const rails = useDisposable(createRails);
  const things = useDisposable(createThings);
  const colours = useDisposable(createThingsTexture);
  return (
    <group>
      <mesh geometry={boards} castShadow receiveShadow>
        <Walnut />
      </mesh>
      <mesh geometry={rails} receiveShadow>
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.6} />
      </mesh>
      <mesh geometry={things} castShadow receiveShadow>
        <meshStandardMaterial map={colours} roughness={0.5} />
      </mesh>
    </group>
  );
}
