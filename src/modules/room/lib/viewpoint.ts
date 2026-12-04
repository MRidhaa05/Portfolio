import * as THREE from "three";
import { getAsset } from "@/modules/assets";
import type { Vec3 } from "@/shared/three";
import type { PlacedItem } from "../model/types";
import type { Viewpoint } from "@/modules/assets";

const toVec = (v: Vec3) => new THREE.Vector3(...v);

/**
 * Converts an item's close-up viewpoint from its local space to world space,
 * so moving or rotating an item in the layout keeps its camera shot correct.
 */
export function resolveItemViewpoint(item: PlacedItem): Viewpoint {
  const local = item.viewpoint ?? getAsset(item.asset).viewpoint;
  const matrix = new THREE.Matrix4().compose(
    toVec(item.position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(item.rotation ?? [0, 0, 0]))),
    new THREE.Vector3().setScalar(item.scale ?? 1),
  );
  return {
    camera: toVec(local.camera).applyMatrix4(matrix).toArray() as Vec3,
    target: toVec(local.target).applyMatrix4(matrix).toArray() as Vec3,
  };
}
