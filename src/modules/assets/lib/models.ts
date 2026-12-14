import { useGLTF } from "@react-three/drei";
import type * as THREE from "three";

/** Downloaded 3D models live here (see public/models/room/CREDITS.md for their authors). */
export const MODELS = "/models/room";

/** Start downloading a model before it is needed (browser only; a no-op on the server). */
export function preloadModel(file: string) {
  if (typeof window !== "undefined") useGLTF.preload(`${MODELS}/${file}`, false);
}

/** Restyle helper: recolour a material and adjust its shine. */
export function tint(material: THREE.MeshStandardMaterial, color: string, roughness?: number, metalness?: number) {
  material.color.set(color);
  if (roughness !== undefined) material.roughness = roughness;
  if (metalness !== undefined) material.metalness = metalness;
}
