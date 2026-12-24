"use client";

import { palette, useDisposable } from "@/shared/three";
import { Walnut } from "../../../lib/walnut";
import { createBoards, createCeramics, createRails } from "../lib/geometry";

/** Three walnut shelves on steel rails. Origin = on the floor against the wall, facing +Z. */
export function WallShelves() {
  const boards = useDisposable(createBoards);
  const rails = useDisposable(createRails);
  const ceramics = useDisposable(createCeramics);
  return (
    <group>
      <mesh geometry={boards} castShadow receiveShadow>
        <Walnut />
      </mesh>
      <mesh geometry={rails} receiveShadow>
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.6} />
      </mesh>
      <mesh geometry={ceramics} receiveShadow>
        <meshStandardMaterial color="#d9cdb8" roughness={0.6} />
      </mesh>
    </group>
  );
}
