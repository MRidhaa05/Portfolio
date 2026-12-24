import * as THREE from "three";

/** Shared every frame between the mat and your hands (no re-renders). */
export const matMotion = {
  /** Where you hold it: the middle of the folded mat's underside. */
  held: { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() },
  /** Moves the mat on by `delta` seconds (set by RoomPrayerMat). */
  step: (() => {}) as (delta: number) => void,
};
