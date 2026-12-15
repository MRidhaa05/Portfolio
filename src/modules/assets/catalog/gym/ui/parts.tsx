"use client";

import type * as THREE from "three";
import { palette } from "@/shared/three";
import { Model } from "../../../lib/Model";
import { preloadModel, tint } from "../../../lib/models";
import { dumbbellLabel, dumbbellSize, GRIP } from "../lib/dumbbell";

const IRON = "#2b2c30";
const CHROME = "#b8bcc4";

const restyleBarbell = (m: THREE.MeshStandardMaterial) => {
  if (m.name === "Barbell_Weights") { m.roughness = 0.75; m.metalness = 0.05; }
  else if (m.name === "Barbell_Bar") tint(m, CHROME, 0.2, 0.95);
  else { m.roughness = 0.35; m.metalness = 0.7; }
};
const BARBELL_FIT = { width: 2.2 };
preloadModel("barbell.glb");

/**
 * A rubber hex dumbbell lying along X, resting on its flats at `position`. Its real size
 * comes from `kg` (see lib/dumbbell.ts): heavier ones have visibly bigger heads.
 * `centered`: origin in the middle of the handle (for holding it) instead of under the heads.
 */
export function Dumbbell({ kg, position, centered = false }: { kg: number; position: [number, number, number]; centered?: boolean }) {
  const { head, thickness, collar } = dumbbellSize(kg);
  const label = dumbbellLabel(kg);
  const radius = head / Math.sqrt(3); // hex corner radius from its height across the flats
  const headX = GRIP.length / 2 + collar.length + thickness / 2;
  const y = centered ? 0 : head / 2;
  return (
    <group position={[position[0], position[1] + y, position[2]]}>
      {/* Knurled chrome grip and the smooth collars either side */}
      <mesh rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[GRIP.radius, GRIP.radius, GRIP.length + 0.01, 20]} />
        <meshStandardMaterial color={CHROME} roughness={0.38} metalness={0.95} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position-x={s * (GRIP.length / 2 + collar.length / 2)} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[collar.radius, collar.radius, collar.length, 24]} />
            <meshStandardMaterial color={CHROME} roughness={0.16} metalness={1} />
          </mesh>
          {/* Head: a hexagonal prism, flat side down so it can't roll */}
          <mesh position-x={s * headX} rotation-z={Math.PI / 2} castShadow receiveShadow>
            <cylinderGeometry args={[radius, radius, thickness, 6]} />
            <meshStandardMaterial color="#17181b" roughness={0.62} metalness={0.05} flatShading />
          </mesh>
          {/* Moulded weight number on the end */}
          {label && (
            <mesh position-x={s * (headX + thickness / 2 + 0.0006)} rotation-y={(s * Math.PI) / 2}>
              <circleGeometry args={[head * 0.36, 28]} />
              <meshStandardMaterial map={label} roughness={0.55} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** Olympic barbell with bumper plates (downloaded model), 2.2 m along X, resting on the floor at `position`. */
export function Barbell({ position }: { position: [number, number, number] }) {
  return <Model file="barbell.glb" fit={BARBELL_FIT} position={position} restyle={restyleBarbell} />;
}

export { IRON, CHROME, palette };
