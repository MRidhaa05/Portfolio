"use client";

import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo } from "react";
import * as THREE from "three";
import { MODELS } from "../../lib/models";

/** Curtain size (metres): rail width, height from floor to rail, and each drawn-back panel's width. */
export const CURTAINS = { width: 4.4, height: 2.95, panel: 0.95 } as const;
const FILE = `${MODELS}/curtains.glb`;

/** Copy of a mesh's geometry in the model's root space, keeping only triangles on one side of x = 0. */
function half(mesh: THREE.Mesh, keep: (x: number) => boolean) {
  const g = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(mesh.matrixWorld);
  const pos = g.getAttribute("position");
  const normal = g.getAttribute("normal");
  const keptP: number[] = [];
  const keptN: number[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    if (!keep(cx)) continue;
    for (let k = 0; k < 3; k++) {
      keptP.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
      if (normal) keptN.push(normal.getX(i + k), normal.getY(i + k), normal.getZ(i + k));
    }
  }
  g.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(keptP, 3));
  if (keptN.length) out.setAttribute("normal", new THREE.Float32BufferAttribute(keptN, 3));
  else out.computeVertexNormals();
  out.computeBoundingBox();
  return out;
}

function CurtainsModel() {
  const { scene } = useGLTF(FILE, false);
  const parts = useMemo(() => {
    scene.updateMatrixWorld(true);
    let cloth: THREE.Mesh | null = null;
    let rail: THREE.Mesh | null = null;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const name = (m.material as THREE.Material).name;
      if (name === "Couch_Blue") cloth = m;
      else rail = m;
    });
    if (!cloth || !rail) return null;
    const left = half(cloth, (x) => x < 0);
    const right = half(cloth, (x) => x >= 0);
    const railGeometry = (rail as THREE.Mesh).geometry.clone().applyMatrix4((rail as THREE.Mesh).matrixWorld);
    railGeometry.computeBoundingBox();
    return { left, right, rail: railGeometry };
  }, [scene]);
  useEffect(() => {
    if (!parts) return;
    return () => [parts.left, parts.right, parts.rail].forEach((g) => g.dispose());
  }, [parts]);
  if (!parts) return null;

  const fabric = <meshStandardMaterial color="#26324a" roughness={1} side={THREE.DoubleSide} />;
  // Fit each panel to its drawn-back width and full height, hung at the rail's ends.
  const panel = (g: THREE.BufferGeometry, side: -1 | 1) => {
    const b = g.boundingBox!;
    const sx = CURTAINS.panel / (b.max.x - b.min.x);
    const sy = (CURTAINS.height - 0.04) / (b.max.y - b.min.y);
    const outer = side < 0 ? b.min.x : b.max.x;
    const x = side * (CURTAINS.width / 2 - 0.05) - outer * sx;
    return (
      <mesh geometry={g} position={[x, -b.min.y * sy, 0]} scale={[sx, sy, 1]} castShadow receiveShadow>
        {fabric}
      </mesh>
    );
  };
  const rb = parts.rail.boundingBox!;
  const railScale = CURTAINS.width / (rb.max.x - rb.min.x);
  return (
    <group>
      {panel(parts.left, -1)}
      {panel(parts.right, 1)}
      <mesh
        geometry={parts.rail}
        // Brackets end flat against the wall (the group sits 12 cm out from it).
        position={[-(rb.min.x + rb.max.x) / 2 * railScale, CURTAINS.height - rb.max.y, -0.115 - rb.min.z]}
        scale={[railScale, 1, 1]}
        castShadow
      >
        <meshStandardMaterial color="#9aa0a8" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Navy curtains drawn back to either side of the window, on a metal rail. */
export function Curtains() {
  return (
    <Suspense fallback={null}>
      <CurtainsModel />
    </Suspense>
  );
}

useGLTF.preload(FILE, false);
