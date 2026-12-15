"use client";

import * as THREE from "three";
import { Model } from "../../../lib/Model";
import { preloadModel, tint } from "../../../lib/models";

const FILE = "mouse-g502.glb";
preloadModel(FILE);

/** The file's materials come through plain white: colour them by name. */
function restyle(m: THREE.MeshStandardMaterial) {
  if (/Glow|Blue/.test(m.name)) {
    tint(m, "#1d6fd1", 0.4, 0);
    m.emissive = new THREE.Color("#3fa3ff");
    m.emissiveIntensity = 1.6;
  } else if (/Metal/.test(m.name)) tint(m, "#8a8d93", 0.35, 0.9);
  else if (/Matt|Rubber/.test(m.name)) tint(m, "#1a1b1e", 0.75, 0);
  else if (/White/.test(m.name)) tint(m, "#c9c9c9", 0.4, 0);
  else if (/Lens/.test(m.name)) tint(m, "#2a1010", 0.2, 0.2);
  else tint(m, "#121316", 0.25, 0.1); // glossy black shell and buttons
}

/**
 * Gaming mouse: the downloaded Logitech G502 model (CC0, Blend Swap #81100; 7.5 ×
 * 13.2 × 4 cm), with a thin underglow lit by `rgb` (the desk's shared colour-cycling
 * glow). Origin = the surface under the mouse; its buttons point to -Z (away from you).
 */
export function GamingMouse({ rgb }: { rgb: THREE.Material }) {
  return (
    <group>
      <Model file={FILE} rotationY={Math.PI} ground={false} restyle={restyle} />
      <mesh scale={[0.036, 0.066, 0.04]} position-y={0.0015} rotation-x={Math.PI / 2} material={rgb}>
        <torusGeometry args={[1, 0.03, 6, 48]} />
      </mesh>
    </group>
  );
}
