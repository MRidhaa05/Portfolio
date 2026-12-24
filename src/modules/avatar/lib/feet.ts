import type { VRM } from "@pixiv/three-vrm";
import * as THREE from "three";
import { buildFoot } from "./footShape";

const FEET = "avatar:feet";
/** Where the ankle is on the model (metres, left side; the right one is mirrored), and how far the toes point out. */
const ANKLE_X = 0.088;
const TOES_OUT = 0.05;
/** The model's own sock-shaped feet are cut off below this height; the trouser legs cover the join. */
const CUT = 0.15;
/** Plain patches of the model's skin texture (u, v): skin, and a lighter spot for the nails. */
const SKIN_UV = [0.49, 0.88] as const;
const NAIL_UV = [0.3613, 0.8193] as const;

/**
 * The body with and without its own feet, each leading to the other. Kept here and not in
 * `userData`, because copying the model (for the menu) would turn that into plain JSON.
 */
const bareOf = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const shodOf = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

const isSkin = (o: THREE.Object3D): o is THREE.SkinnedMesh => {
  const { material, isMesh } = o as THREE.Mesh;
  return isMesh && [material].flat().some((m) => /Body_00_SKIN/i.test(m.name));
};

function feetGeometry(skeleton: THREE.Skeleton, like: THREE.BufferGeometry) {
  const foot = buildFoot();
  const count = foot.positions.length / 3;
  const position = new Float32Array(count * 6);
  const normal = new Float32Array(count * 6);
  const uv = new Float32Array(count * 4);
  const skinIndex = new Uint16Array(count * 8);
  const skinWeight = new Float32Array(count * 8);
  const skin: number[] = [];
  const nails: number[] = [];
  const [sin, cos] = [Math.sin(TOES_OUT), Math.cos(TOES_OUT)];
  const bone = (name: string) => skeleton.bones.findIndex((b) => b.name === name);

  (["L", "R"] as const).forEach((side, s) => {
    const mirror = s ? -1 : 1;
    const bones = [bone(`J_Bip_${side}_Foot`), bone(`J_Bip_${side}_LowerLeg`)];
    for (let i = 0; i < count; i++) {
      const to = s * count + i;
      const [x, y, z] = foot.positions.slice(i * 3, i * 3 + 3);
      const [a, b, c] = foot.normals.slice(i * 3, i * 3 + 3);
      position.set([mirror * (ANKLE_X + x * cos + z * sin), y, z * cos - x * sin], to * 3);
      normal.set([mirror * (a * cos + c * sin), b, c * cos - a * sin], to * 3);
      uv.set(i < foot.nailsFrom ? [SKIN_UV[0] + x * 0.2, SKIN_UV[1] + z * 0.2] : NAIL_UV, to * 2);
      // The foot turns at the ankle, the shaft stays with the shin.
      const shin = THREE.MathUtils.smoothstep(y, 0.09, 0.16);
      skinIndex.set([bones[0], bones[1], 0, 0], to * 4);
      skinWeight.set([1 - shin, shin, 0, 0], to * 4);
    }
    for (let i = 0; i < foot.index.length; i += 3) {
      const [a, b, c] = foot.index.slice(i, i + 3).map((v) => v + s * count);
      (i < foot.skinCount ? skin : nails).push(a, s ? c : b, s ? b : c);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  geometry.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  geometry.setIndex([...skin, ...nails]);
  // The same materials as the body: skin, then its ink outline (none around the nails).
  if (like.groups.length) {
    geometry.addGroup(0, skin.length + nails.length, 0);
    geometry.addGroup(0, skin.length, 1);
  }
  return geometry;
}

/** The body without its own feet; everything but the list of triangles is shared. */
function withoutFeet(body: THREE.BufferGeometry) {
  const { position } = body.attributes;
  const from = body.index!;
  const kept: number[] = [];
  const groups: { start: number; count: number; materialIndex?: number }[] = [];
  for (const group of body.groups.length ? body.groups : [{ start: 0, count: from.count }]) {
    const start = kept.length;
    for (let i = group.start; i < Math.min(from.count, group.start + group.count); i += 3) {
      const corners = [from.getX(i), from.getX(i + 1), from.getX(i + 2)];
      if (corners.some((c) => position.getY(c) > CUT)) kept.push(...corners);
    }
    groups.push({ ...group, start, count: kept.length - start });
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(body.attributes)) geometry.setAttribute(name, attribute);
  geometry.morphAttributes = body.morphAttributes;
  geometry.morphTargetsRelative = body.morphTargetsRelative;
  geometry.setIndex(kept);
  if (body.groups.length) for (const g of groups) geometry.addGroup(g.start, g.count, g.materialIndex);
  return geometry;
}

/** Gives a freshly loaded model bare feet (hidden until `showBareFeet`). */
export function addBareFeet(vrm: VRM) {
  const bodies: THREE.SkinnedMesh[] = [];
  vrm.scene.traverse((o) => {
    if (isSkin(o)) bodies.push(o);
  });
  const [body] = bodies;
  if (!body) return;
  for (const { geometry } of bodies) {
    const bare = withoutFeet(geometry);
    bareOf.set(geometry, bare);
    shodOf.set(bare, geometry);
  }
  const feet = new THREE.SkinnedMesh(feetGeometry(body.skeleton, body.geometry), body.material);
  feet.name = FEET;
  feet.visible = false;
  feet.castShadow = true;
  feet.frustumCulled = false;
  feet.position.copy(body.position);
  feet.quaternion.copy(body.quaternion);
  feet.scale.copy(body.scale);
  feet.bind(body.skeleton, body.bindMatrix);
  body.parent!.add(feet);
}

/** Shoes off (or on again), on this copy of the model only. */
export function showBareFeet(vrm: VRM, bare: boolean) {
  const feet = vrm.scene.getObjectByName(FEET);
  if (!feet) return;
  feet.visible = bare;
  vrm.scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh === feet) return;
    const other = (bare ? bareOf : shodOf).get(mesh.geometry);
    if (other) mesh.geometry = other;
    else if ([mesh.material].flat().some((m) => /shoes/i.test(m.name))) mesh.visible = !bare;
  });
}
