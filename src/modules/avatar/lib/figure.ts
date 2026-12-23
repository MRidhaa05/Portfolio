import { VRMHumanoid, type VRM, type VRMHumanBones } from "@pixiv/three-vrm";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

/**
 * A second copy of your loaded avatar, so it can stand somewhere else at the same time
 * (the menu) with its own pose and its own clothes. Meshes and textures are shared
 * with the original; only the skeleton and the materials are new.
 */
export function createFigure(vrm: VRM) {
  const scene = cloneSkinned(vrm.scene) as THREE.Group;
  scene.getObjectByName(vrm.humanoid.normalizedHumanBonesRoot.name)?.removeFromParent();

  // The copy starts in whatever pose the original is in: put its bones back in the rest pose.
  const rest = vrm.humanoid.rawRestPose;
  const humanBones = {} as VRMHumanBones;
  for (const [name, bone] of Object.entries(vrm.humanoid.rawHumanBones) as [keyof VRMHumanBones, { node: THREE.Object3D } | undefined][]) {
    const node = bone && scene.getObjectByName(bone.node.name);
    if (!node) continue;
    const pose = rest[name];
    if (pose?.position) node.position.fromArray(pose.position);
    if (pose?.rotation) node.quaternion.fromArray(pose.rotation);
    humanBones[name] = { node } as never;
  }

  // The rig is measured in plain model space, as when the file was loaded.
  const { position, quaternion, scale } = scene;
  const placed = { quaternion: quaternion.clone(), scale: scale.clone() };
  position.set(0, 0, 0);
  quaternion.identity();
  scale.setScalar(1);
  scene.updateMatrixWorld(true);
  const humanoid = new VRMHumanoid(humanBones);
  scene.add(humanoid.normalizedHumanBonesRoot);
  quaternion.copy(placed.quaternion);
  scale.copy(placed.scale);

  // Own materials: trying an outfit on here must not change what the original wears.
  const copies = new Map<THREE.Material, THREE.Material>();
  const own = (material: THREE.Material) => {
    let copy = copies.get(material);
    if (!copy) {
      // (`clone` would turn the textures kept in userData into JSON: hand them over as they are)
      const kept = material.userData;
      material.userData = {};
      copy = material.clone();
      material.userData = kept;
      copy.userData = { ...kept };
      copies.set(material, copy);
    }
    return copy;
  };
  // Blinks come from the original's face.
  const faces: { from: THREE.Mesh; to: THREE.Mesh }[] = [];
  const originals: THREE.Mesh[] = [];
  vrm.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) originals.push(o as THREE.Mesh);
  });
  let i = 0;
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const from = originals[i++];
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
    if (from?.morphTargetInfluences && mesh.morphTargetInfluences) faces.push({ from, to: mesh });
  });

  const figure = { scene, humanoid, meta: vrm.meta } as unknown as VRM;
  return {
    vrm: figure,
    update() {
      for (const { from, to } of faces) for (let k = 0; k < to.morphTargetInfluences!.length; k++) to.morphTargetInfluences![k] = from.morphTargetInfluences![k];
      humanoid.update();
    },
    dispose() {
      for (const copy of copies.values()) copy.dispose();
    },
  };
}
