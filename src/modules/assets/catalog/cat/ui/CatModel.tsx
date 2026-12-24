"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useDisposable } from "@/shared/three";
import { MODELS, preloadModel } from "../../../lib/models";
import { CAT_COATS, type CatCoat } from "../config/coats";

const FILE = "cat.glb";
/** How far one loop of the walk carries the cat (metres), so its paws don't slide. */
const WALK_LOOP = 0.185;
const CLIPS = ["stand", "walk", "sit", "nap"] as const;
const UP = new THREE.Vector3(0, 1, 0);
const SIDE = new THREE.Vector3(1, 0, 0);

/** What the cat is doing. Changed from outside, read every frame. */
export interface CatMotion {
  clip: (typeof CLIPS)[number];
  /** Metres per second over the floor. */
  speed: number;
  /** Where the head turns, on top of the clip (radians). */
  look: number;
  nod: number;
  /** Eyes closed by choice (a purr); napping and blinking close them anyway. */
  content: boolean;
}

/** The cat itself: origin between its paws, facing +Z, about 0.32 m tall. */
export function CatModel({ coat, motion }: { coat: CatCoat; motion: React.RefObject<CatMotion> }) {
  const { scene, animations } = useGLTF(`${MODELS}/${FILE}`, false);
  const maps = useTexture(CAT_COATS.map((c) => `${MODELS}/${c.file}`));
  const map = maps[CAT_COATS.findIndex((c) => c.id === coat)];
  // Both sides for the paper-thin whiskers; the shadow settings match your character's, so they share a shader.
  const material = useDisposable(() => wear(new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, shadowSide: THREE.BackSide, alphaTest: 0.01 }), map));

  const rig = useMemo(() => buildRig(scene, animations), [scene, animations]);
  // Before the first frame, or the file's own material would be drawn (and compiled) once.
  useLayoutEffect(() => startRig(rig, material), [rig, material]);
  useEffect(() => void wear(material, map), [map, material]);

  const now = useRef({ look: 0, nod: 0, blink: 2 });
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const m = motion.current;
    const n = now.current;
    rig.actions.forEach((action, i) => {
      const weight = THREE.MathUtils.damp(action.getEffectiveWeight(), CLIPS[i] === m.clip ? 1 : 0, 7, delta);
      action.setEffectiveWeight(weight);
      if (CLIPS[i] === "walk") action.setEffectiveTimeScale(m.speed / WALK_LOOP);
    });
    // The mixer only writes bones that moved, so take last frame's look off first.
    rig.head.quaternion.copy(rig.rest);
    rig.mixer.update(delta);
    rig.rest.copy(rig.head.quaternion);
    n.look = THREE.MathUtils.damp(n.look, m.look, 5, delta);
    n.nod = THREE.MathUtils.damp(n.nod, m.nod, 5, delta);
    turn(rig.head, scene, UP, n.look);
    turn(rig.head, scene, SIDE, n.nod);

    n.blink -= delta;
    if (n.blink < -0.13) n.blink = 2 + Math.random() * 4;
    const position = m.clip === "nap" || m.content || n.blink < 0 ? rig.closed : rig.open;
    if (rig.geometry.getAttribute("position") !== position) rig.geometry.setAttribute("position", position);
  });

  return <primitive object={scene} />;
}

type Rig = ReturnType<typeof buildRig>;
function buildRig(scene: THREE.Object3D, animations: THREE.AnimationClip[]) {
  const mesh = scene.getObjectByProperty("type", "SkinnedMesh") as THREE.SkinnedMesh;
  const head = scene.getObjectByName("head")!;
  const original = mesh.geometry;
  const geometry = original.clone();
  const open = geometry.getAttribute("position") as THREE.BufferAttribute;
  // The file holds "eyes closed" as offsets. Swapping positions instead of morphing
  // lets the cat share its shadow shader with your character.
  const offsets = mesh.geometry.morphAttributes.position![0];
  const closed = open.clone();
  for (let i = 0; i < closed.count; i++) {
    closed.setXYZ(i, open.getX(i) + offsets.getX(i), open.getY(i) + offsets.getY(i), open.getZ(i) + offsets.getZ(i));
  }
  geometry.morphAttributes = {};
  const mixer = new THREE.AnimationMixer(scene);
  const actions = CLIPS.map((name) => mixer.clipAction(THREE.AnimationClip.findByName(animations, name)!));
  return { mesh, head, original, geometry, open, closed, mixer, actions, rest: head.quaternion.clone() };
}

/** Puts the rig to work on the loaded model; the result undoes it. */
function startRig({ mesh, original, geometry, mixer, actions }: Rig, material: THREE.Material) {
  mesh.geometry = geometry;
  mesh.morphTargetInfluences = undefined;
  mesh.morphTargetDictionary = undefined;
  mesh.material = material;
  mesh.castShadow = true;
  mesh.frustumCulled = false; // its bounds don't follow the bones
  actions.forEach((action, i) => action.play().setEffectiveWeight(i === CLIPS.indexOf("sit") ? 1 : 0));
  return () => {
    mixer.stopAllAction();
    mesh.geometry = original; // the loaded file is kept and used again next time
    geometry.dispose();
  };
}

function wear(material: THREE.MeshStandardMaterial, map: THREE.Texture) {
  if (map.flipY) {
    map.flipY = false; // glTF texture coordinates
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
  }
  material.map = map;
  return material;
}

const q = new THREE.Quaternion();
const spin = new THREE.Quaternion();
/** Turn a bone about one of the cat's own axes, whatever way the bone itself points. */
function turn(bone: THREE.Object3D, root: THREE.Object3D, axis: THREE.Vector3, angle: number) {
  q.identity();
  for (let o = bone.parent; o && o !== root; o = o.parent) q.premultiply(o.quaternion);
  bone.quaternion.premultiply(spin.setFromAxisAngle(axis, angle).multiply(q).premultiply(q.invert()));
}

preloadModel(FILE);
