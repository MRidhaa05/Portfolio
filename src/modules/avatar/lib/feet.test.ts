import type { VRM } from "@pixiv/three-vrm";
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { describe, expect, it } from "vitest";
import { addBareFeet, showBareFeet } from "./feet";

/** A stand-in for the model: one triangle of foot, one of thigh, and a shoe. */
function model() {
  const bones = ["J_Bip_L_Foot", "J_Bip_R_Foot", "J_Bip_L_LowerLeg", "J_Bip_R_LowerLeg"].map((name) => Object.assign(new THREE.Bone(), { name }));
  const skeleton = new THREE.Skeleton(bones);
  const skinned = (materialName: string) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.02, 0, 0.1, 0.02, 0, 0, 0.05, 0.1, 0, 0.8, 0, 0.1, 0.8, 0, 0, 0.9, 0], 3));
    geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Array(24).fill(0), 4));
    geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(new Array(24).fill(0.25), 4));
    geometry.setIndex([0, 1, 2, 3, 4, 5]);
    const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial({ name: materialName }));
    mesh.name = materialName;
    mesh.bind(skeleton);
    return mesh;
  };
  const scene = new THREE.Group().add(...bones, skinned("N00_Body_00_SKIN"), skinned("N00_Shoes_01_CLOTH"));
  return { scene } as unknown as VRM;
}
const look = (vrm: VRM) => {
  const body = vrm.scene.getObjectByName("N00_Body_00_SKIN") as THREE.Mesh;
  return { feet: vrm.scene.getObjectByName("avatar:feet")!.visible, shoes: vrm.scene.getObjectByName("N00_Shoes_01_CLOTH")!.visible, corners: body.geometry.index!.count };
};
const SHOD = { feet: false, shoes: true, corners: 6 };
const BARE = { feet: true, shoes: false, corners: 3 };

describe("taking the shoes off", () => {
  it("swaps the shoes for bare feet and back", () => {
    const vrm = model();
    addBareFeet(vrm);
    expect(look(vrm)).toEqual(SHOD);
    for (let i = 0; i < 2; i++) {
      showBareFeet(vrm, true);
      showBareFeet(vrm, true);
      expect(look(vrm)).toEqual(BARE);
      showBareFeet(vrm, false);
      expect(look(vrm)).toEqual(SHOD);
    }
  });

  it("works on a copy of the model without changing the original", () => {
    const vrm = model();
    addBareFeet(vrm);
    const copy = { scene: clone(vrm.scene) } as unknown as VRM;
    showBareFeet(copy, true);
    expect(look(copy)).toEqual(BARE);
    expect(look(vrm)).toEqual(SHOD);
    const barefootCopy = { scene: clone(copy.scene) } as unknown as VRM;
    showBareFeet(barefootCopy, false);
    expect(look(barefootCopy)).toEqual(SHOD);
  });
});
