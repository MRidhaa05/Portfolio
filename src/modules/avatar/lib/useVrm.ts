import { VRMLoaderPlugin, VRMUtils, type VRM } from "@pixiv/three-vrm";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { AVATAR } from "../config/avatar";
import { applyAnimeStyle, applyLook } from "./customize";
import { addBareFeet } from "./feet";

const prepared = new WeakSet<VRM>();

/** Rest-pose eye height of a freshly loaded VRM (before scaling). */
function measureEyeHeight(vrm: VRM) {
  vrm.scene.updateMatrixWorld(true);
  const head = vrm.humanoid.getRawBoneNode("head");
  if (!head) return 1.4;
  const y = head.getWorldPosition(new THREE.Vector3()).y;
  return y + (vrm.lookAt?.offsetFromHeadBone.y ?? 0.06);
}

/**
 * Loads the VRM once (suspends while loading) and prepares it for the web:
 * faces +Z, merged skeletons, shadows, first-person head culling and a scale
 * that puts its eyes at `AVATAR.eyeHeight`.
 */
export function useVrm(url: string = AVATAR.vrmUrl): VRM {
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    loader.register((parser) => new VRMLoaderPlugin(parser));
  });
  const vrm = gltf.userData.vrm as VRM | undefined;
  if (!vrm) throw new Error(`${url} is not a VRM file`);

  if (!prepared.has(vrm)) {
    prepared.add(vrm);
    VRMUtils.removeUnnecessaryVertices(vrm.scene);
    VRMUtils.combineSkeletons(vrm.scene);
    VRMUtils.rotateVRM0(vrm); // VRM 0.x models face -Z; normalise to +Z
    vrm.scene.traverse((object) => {
      object.frustumCulled = false; // skinned meshes have unreliable bounds
      if ((object as THREE.Mesh).isMesh) object.castShadow = true;
    });
    vrm.firstPerson?.setup(); // hides the head from the first-person camera
    applyAnimeStyle(vrm);
    applyLook(vrm);
    addBareFeet(vrm);
    vrm.scene.scale.setScalar(AVATAR.eyeHeight / measureEyeHeight(vrm));
    // Optionally switch off hair or clothes physics (spring bones) by joint name.
    const manager = vrm.springBoneManager;
    if (manager) {
      for (const joint of [...manager.joints]) {
        const isHair = /hair/i.test(joint.bone.name);
        if ((isHair && !AVATAR.physics.hair) || (!isHair && !AVATAR.physics.clothes)) manager.deleteJoint(joint);
      }
    }
    // Spring bones measure bone lengths at load; re-measure after scaling the model.
    vrm.scene.updateMatrixWorld(true);
    vrm.springBoneManager?.setInitState();
  }
  return vrm;
}
