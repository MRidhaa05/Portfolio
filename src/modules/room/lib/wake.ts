import * as THREE from "three";
import { BED_POSES } from "../config/wake";

const LYING = new THREE.Quaternion().setFromRotationMatrix(
  // Body up (local Y) → towards the headboard (-X); face (local Z) → the ceiling (+Y).
  new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)),
);
const SIT_UP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2); // facing the foot (+X)
const EDGE = new THREE.Quaternion(); // facing the room (+Z)

const ease = (t: number) => THREE.MathUtils.smootherstep(t, 0, 1);
const a = new THREE.Vector3();
const b = new THREE.Vector3();

/**
 * Your avatar's transform while getting out of bed.
 * `sitUp` 0→1: lying → sitting up; `swing` 0→1: → sitting on the edge.
 */
export function bedPose(sitUp: number, swing: number, position: THREE.Vector3, quaternion: THREE.Quaternion) {
  const s = ease(sitUp);
  const w = ease(swing);
  a.set(...BED_POSES.lying).lerp(b.set(...BED_POSES.sitUp), s);
  position.copy(a).lerp(b.set(...BED_POSES.edge), w);
  position.y += Math.sin(w * Math.PI) * 0.05; // a little lift as you shuffle round
  quaternion.slerpQuaternions(LYING, SIT_UP, s).slerp(EDGE, w);
}

/** The pose asleep in bed (shown in the overview until you wake up). */
export const SLEEPING = (() => {
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  bedPose(0, 0, position, quaternion);
  return { position: position.toArray() as [number, number, number], quaternion };
})();
