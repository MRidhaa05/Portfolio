"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { useDisposable, useReducedMotion } from "@/shared/three";
import { MODELS } from "../../../lib/models";
import { createRgbMaterial, FLOW } from "../lib/rgbMaterial";
import { BOARD_MODEL } from "../lib/specs";

/**
 * The motherboard with its liquid cooler and memory. Their lights run in step with the fans'
 * (same shader) and spill onto the parts around them. One draw call.
 */
export function Board() {
  const { scene } = useGLTF(`${MODELS}/${BOARD_MODEL}`, false);
  const model = scene.getObjectByName("PcBoard") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  const geometry = useDisposable(() => {
    const { attributes, index } = model.geometry;
    const own = new THREE.BufferGeometry().setIndex(index);
    for (const name of ["position", "normal", "uv"]) own.setAttribute(name, attributes[name]);
    own.setAttribute("part", attributes._part);
    own.setAttribute("shade", attributes._shade);
    return own;
  });
  const material = useDisposable(() => createRgbMaterial(model.material.map));
  const reduced = useReducedMotion();
  const mesh = useRef<THREE.InstancedMesh>(null);

  // One "instance", so it shares the fans' shader program.
  useLayoutEffect(() => {
    const board = mesh.current;
    if (!board) return;
    board.setMatrixAt(0, new THREE.Matrix4());
    board.instanceMatrix.needsUpdate = true;
    board.computeBoundingSphere();
    const map = (board.material as THREE.ShaderMaterial).uniforms.uPicture.value as THREE.Texture | null;
    if (map) {
      map.anisotropy = 8; // seen at a slant from the chair
      map.needsUpdate = true;
    }
  }, []);

  useFrame(({ clock }) => {
    if (!mesh.current || reduced) return;
    (mesh.current.material as THREE.ShaderMaterial).uniforms.uHue.value = (clock.elapsedTime * FLOW) % 1;
  });

  // Inside the case, so it is left out of the collision shapes.
  return <instancedMesh ref={mesh} args={[geometry, material, 1]} raycast={() => null} userData={{ noCollide: true }} />;
}
