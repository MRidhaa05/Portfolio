"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { useDisposable, useReducedMotion } from "@/shared/three";
import { createFanGeometry, createFanMaterial, FANS, SPEED } from "../lib/fans";

/** Times a second the colours travel round the rings. */
const FLOW = 0.12;

const place = new THREE.Object3D();

/** The case's six RGB fans: spinning blades and light rings, in one draw call. */
export function Fans() {
  const geometry = useDisposable(createFanGeometry);
  const material = useDisposable(createFanMaterial);
  const reduced = useReducedMotion();
  const mesh = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const fans = mesh.current;
    if (!fans) return;
    FANS.forEach(({ at, faces }, i) => {
      place.position.set(...at);
      if (faces === "down") place.rotation.set(Math.PI / 2, 0, 0);
      else place.rotation.set(0, Math.PI, 0);
      place.updateMatrix();
      fans.setMatrixAt(i, place.matrix);
    });
    fans.instanceMatrix.needsUpdate = true;
    fans.computeBoundingSphere();
  }, []);

  useFrame(({ clock }) => {
    if (!mesh.current || reduced) return;
    const u = (mesh.current.material as THREE.ShaderMaterial).uniforms;
    u.uTurn.value = (clock.elapsedTime * SPEED * Math.PI * 2) % (Math.PI * 2);
    u.uHue.value = (clock.elapsedTime * FLOW) % 1;
  });

  // Inside the case, so they are left out of the collision shapes.
  return <instancedMesh ref={mesh} args={[geometry, material, FANS.length]} raycast={() => null} userData={{ noCollide: true }} />;
}
