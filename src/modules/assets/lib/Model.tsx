"use client";

import { useGLTF } from "@react-three/drei";
import { Suspense, useLayoutEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { mergeStatic, type Vec3 } from "@/shared/three";

import { MODELS } from "./models";

export interface ModelFit {
  /** Target size in metres along each axis (after `rotationY`). Give one or more. */
  width?: number;
  height?: number;
  depth?: number;
  /** Scale every axis by the same amount (default), or stretch each axis to its own target. */
  uniform?: boolean;
}

export interface ModelProps {
  /** File in public/models/room, e.g. "bed.glb". */
  file: string;
  /** Turns the model about Y first (most models face +Z; some need a quarter turn). */
  rotationY?: number;
  /** Size it to these measurements… */
  fit?: ModelFit;
  /** …or scale it by hand (ignored when `fit` is given). */
  scale?: number | Vec3;
  /** Put the bottom-centre of the model at the origin (default true). */
  ground?: boolean;
  position?: Vec3;
  /** Node names to leave out (and everything under them). */
  hide?: string[];
  /** Adjust the model's own nodes once after loading (e.g. lower a desk's legs). */
  prepare?: (root: THREE.Object3D) => void;
  /** Restyle a material (called once per material, on this placement's own copy of it). */
  restyle?: (material: THREE.MeshStandardMaterial, mesh: THREE.Mesh) => void;
  /** Bake meshes that share a material into one draw call (default true; turn off if you animate nodes). */
  merge?: boolean;
  children?: ReactNode;
}

const box = new THREE.Box3();
const size = new THREE.Vector3();

function ModelInner({ file, rotationY = 0, fit, scale = 1, ground = true, position, hide, prepare, restyle, merge = true, children }: ModelProps) {
  const { scene } = useGLTF(`${MODELS}/${file}`, false);

  const { object, transform, root } = useMemo(() => {
    const root = scene.clone(true);
    const copies = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    prepare?.(root);
    if (hide?.length) {
      root.traverse((node) => {
        if (hide.includes(node.name)) node.visible = false;
      });
    }
    root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Own copy of each material, so restyling one placement never leaks into another
      // (one copy per original, so meshes that shared a material still do and can merge).
      const materials = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => {
        let copy = copies.get(m);
        if (!copy) {
          copy = m.clone() as THREE.MeshStandardMaterial;
          copy.envMapIntensity = 0.9;
          restyle?.(copy, mesh);
          copies.set(m, copy);
        }
        return copy;
      });
      mesh.material = Array.isArray(mesh.material) ? materials : materials[0];
    });

    // Measure the model after its quarter turn, then work out scale and offset.
    const turned = new THREE.Group();
    turned.rotation.y = rotationY;
    turned.add(root);
    turned.updateMatrixWorld(true);
    box.makeEmpty();
    root.traverse((node) => {
      if ((node as THREE.Mesh).isMesh && node.visible) box.expandByObject(node);
    });
    box.getSize(size);
    let s: Vec3 = typeof scale === "number" ? [scale, scale, scale] : scale;
    if (fit) {
      const ratios = [fit.width && fit.width / size.x, fit.height && fit.height / size.y, fit.depth && fit.depth / size.z];
      const given = ratios.filter((r): r is number => typeof r === "number" && Number.isFinite(r));
      const even = given.length ? Math.min(...given) : 1;
      s = fit.uniform === false ? [ratios[0] || even, ratios[1] || even, ratios[2] || even] : [even, even, even];
    }
    const offset: Vec3 = ground ? [-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2] : [0, 0, 0];
    return { object: turned, transform: { scale: s, offset }, root };
  }, [scene, rotationY, fit, scale, ground, hide, prepare, restyle]);
  // In an effect (not the memo above) so React's dev double-mount re-merges after undoing.
  useLayoutEffect(() => (merge ? mergeStatic(root) : undefined), [root, merge]);

  return (
    <group position={position}>
      <group scale={transform.scale}>
        <group position={transform.offset}>
          <primitive object={object} />
        </group>
      </group>
      {children}
    </group>
  );
}

/**
 * A downloaded model (glTF/GLB) placed like the hand-built assets: bottom-centre on
 * the origin, sized in metres, with shadows on. Shows nothing until it has loaded.
 */
export function Model(props: ModelProps) {
  return (
    <Suspense fallback={null}>
      <ModelInner {...props} />
    </Suspense>
  );
}
