"use client";

import { CHROME } from "./parts";
import { plateFace, PLATES, type PlateKg } from "../lib/plates";

/** One Olympic plate, its hole along X (as if on a horn or bar pointing along X), centred on the origin. */
export function Plate({ kg }: { kg: PlateKg }) {
  const { radius, thickness, color } = PLATES[kg];
  const face = plateFace(kg);
  const hub = 0.05; // steel insert
  return (
    <group rotation-z={Math.PI / 2}>
      {/* Rubber rim (the face texture is on the two flat ends) */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, thickness, 48, 1, true]} />
        <meshStandardMaterial color={color} roughness={0.75} side={2} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position-y={(s * thickness) / 2} rotation-x={(-s * Math.PI) / 2}>
          <mesh receiveShadow>
            <ringGeometry args={[hub, radius, 48]} />
            <meshStandardMaterial map={face} color={face ? "#ffffff" : color} roughness={0.72} />
          </mesh>
          {/* Steel insert with the 50 mm hole */}
          <mesh position-z={0.0015}>
            <ringGeometry args={[0.026, hub, 32]} />
            <meshStandardMaterial color={CHROME} roughness={0.25} metalness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
