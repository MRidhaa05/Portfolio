import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { createWoodTexture, palette } from "@/shared/three";
import { MODELS, preloadModel } from "../../../lib/models";
import { PIECE_SCALE } from "../lib/board";
import { findGrip, sliceUp, type Grip, type Slice } from "../lib/grip";
import type { MadeShape, PieceFinish, ShapeId } from "../lib/looks";
import { polish } from "../lib/polish";
import type { Color, Kind } from "../lib/rules";
import { shapeGeometry } from "../lib/shapes";

/** "A Beautiful Game" marble chess set (see shared/config/credits.ts). */
export const CHESS_MODEL = "chess-set.glb";
preloadModel(CHESS_MODEL);
/** Piece sets in a file of their own, loaded when picked: one mesh per kind, facing +Z, real size. */
const SETS: Partial<Record<ShapeId, string>> = { heirloom: "chess-heirloom.glb" };
preloadModel("chess-heirloom.glb");

export type PieceState = "idle" | "hover" | "selected";

/** One kind of piece, ready to copy: base centred on the origin, facing +Z, real size. */
export interface PieceTemplate {
  /** The model's own node, or a shape made in code. */
  source: { node: THREE.Object3D; offset: THREE.Vector3; turn: number } | { geometry: THREE.BufferGeometry };
  /** The set's own surface, for when no finish is picked. */
  paint?: THREE.Texture | null;
  height: number;
  radius: number;
  grip: Grip;
  /** How far it reaches from its axis at a height above its base (metres). */
  reach: (height: number) => number;
}
const reachOf = (slices: Slice[]) => (height: number) => slices[Math.round(height / (slices[1].y - slices[0].y))]?.radius ?? 0;
export type PieceTemplates = Record<Color, Record<Kind, PieceTemplate>>;

/** Node names in chess-set.glb. Pawns are a body with a glass top as its child. */
const NODE: Record<Kind, string> = { k: "King", q: "Queen", r: "Castle", b: "Bishop", n: "Knight", p: "Pawn_Body" };
const KINDS = Object.keys(NODE) as Kind[];

const box = new THREE.Box3();
const size = new THREE.Vector3();
const corner = new THREE.Vector3();

function findNode(scene: THREE.Object3D, kind: Kind, color: Color) {
  const name = `${NODE[kind]}_${color.toUpperCase()}`;
  const node = scene.getObjectByName(name) ?? scene.getObjectByName(`${name}1`);
  if (!node) throw new Error(`chess-set.glb has no node "${name}"`);
  return node;
}

const meshOf = (scene: THREE.Object3D, name: string) => scene.getObjectByName(name) as THREE.Mesh;

/** Every triangle corner of some geometry, moved by `matrix`. */
function corners(geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, out: number[]) {
  const { position } = geometry.attributes;
  const count = geometry.index?.count ?? position.count;
  for (let i = 0; i < count; i++) {
    corner.fromBufferAttribute(position, geometry.index ? geometry.index.getX(i) : i).applyMatrix4(matrix);
    out.push(corner.x, corner.y, corner.z);
  }
}

function modelTemplate(original: THREE.Object3D, turn: number, round: boolean): PieceTemplate {
  // (A copy in the same place, so the loaded model itself stays as it is.)
  const node = original.clone(true);
  node.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) mesh.geometry = polish(mesh.geometry, round);
  });
  const stand = new THREE.Group().add(node);
  original.parent!.matrixWorld.decompose(stand.position, stand.quaternion, stand.scale);
  stand.updateMatrixWorld(true);
  box.setFromObject(node).getSize(size);
  const centre = box.getCenter(new THREE.Vector3());
  const parent = new THREE.Vector3().setFromMatrixPosition(node.parent!.matrixWorld);
  const place = new THREE.Matrix4().makeRotationY(turn).scale(corner.setScalar(PIECE_SCALE)).multiply(new THREE.Matrix4().makeTranslation(-centre.x, -box.min.y, -centre.z));
  const triangles: number[] = [];
  const height = size.y * PIECE_SCALE;
  const radius = (Math.max(size.x, size.z) / 2) * PIECE_SCALE;
  // The clone keeps the node's own local transform; this moves it off the square it
  // stood on in the model so its base is centred on the origin.
  const offset = new THREE.Vector3(-centre.x, -box.min.y, -centre.z).add(parent);
  node.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) corners(mesh.geometry, place.clone().multiply(mesh.matrixWorld), triangles);
  });
  const slices = sliceUp(triangles, height);
  return { source: { node, offset, turn }, height, radius, grip: findGrip(slices, height), reach: reachOf(slices) };
}

function shapeTemplate(geometry: THREE.BufferGeometry): PieceTemplate {
  geometry.computeBoundingBox();
  const { max } = geometry.boundingBox!;
  const triangles: number[] = [];
  corners(geometry, new THREE.Matrix4(), triangles);
  const slices = sliceUp(triangles, max.y);
  return { source: { geometry }, height: max.y, radius: Math.max(max.x, max.z), grip: findGrip(slices, max.y), reach: reachOf(slices) };
}

/** Made once per shape and kept: switching back and forth is instant. */
const made = new Map<ShapeId, PieceTemplates>();

/** The marble board from the model, and the pieces in the shape you picked. */
export function useChessModel(shape: ShapeId) {
  const { scene } = useGLTF(`${MODELS}/${CHESS_MODEL}`, false);
  const { scene: set } = useGLTF(`${MODELS}/${SETS[shape] ?? CHESS_MODEL}`, false);
  return useMemo(() => {
    let templates = made.get(shape);
    if (!templates) {
      if (shape === "carved") {
        scene.updateMatrixWorld(true);
        // The two armies face each other in the model; turned so both face +Z, like the ones made in code.
        const side = (color: Color) => Object.fromEntries(KINDS.map((k) => [k, modelTemplate(findNode(scene, k, color), color === "w" ? 0 : Math.PI, k !== "r" && k !== "n")])) as Record<Kind, PieceTemplate>;
        templates = { w: side("w"), b: side("b") };
      } else {
        const both = Object.fromEntries(KINDS.map((k) => [k, shapeTemplate(SETS[shape] ? meshOf(set, k).geometry : shapeGeometry(shape as MadeShape, k))])) as Record<Kind, PieceTemplate>;
        const painted = (color: Color) => {
          const paint = SETS[shape] && set.getObjectByName(`paint-${color}`) ? (meshOf(set, `paint-${color}`).material as THREE.MeshStandardMaterial).map : null;
          return Object.fromEntries(KINDS.map((k) => [k, { ...both[k], paint }])) as Record<Kind, PieceTemplate>;
        };
        templates = { w: painted("w"), b: painted("b") };
      }
      made.set(shape, templates);
    }
    return { templates, board: scene.getObjectByName("Chessboard")! };
  }, [scene, set, shape]);
}

/**
 * Pawn tops are glass that uses real transmission in the model. Transmission makes
 * three.js draw the whole room a second time each frame, so they become clear,
 * glossy, slightly see-through glass instead (looks the same at this size).
 */
function cheapGlass(material: THREE.MeshPhysicalMaterial) {
  material.transmission = 0;
  material.thickness = 0;
  material.transparent = true;
  material.opacity = 0.55;
  material.roughness = 0.04;
  material.metalness = 0.1;
  material.clearcoat = 1;
  material.clearcoatRoughness = 0.03;
  material.depthWrite = false;
}

export interface PieceMesh {
  object: THREE.Object3D;
  materials: THREE.MeshStandardMaterial[];
}

/** Wood grain (or plain white, so every finish uses the same shader), made once and shared. */
const textures = new Map<string, THREE.Texture>();
function pieceTexture({ color, grain }: PieceFinish) {
  const key = grain ? color + grain : "plain";
  let texture = textures.get(key);
  if (!texture) {
    texture = grain
      ? createWoodTexture({ base: color, grain, seed: 41, density: 34, size: 512, repeat: [1, 1] })
      : createWoodTexture({ base: "#ffffff", grain: "#ffffff", size: 8 });
    textures.set(key, texture);
  }
  return texture;
}

/** Same kind of material as the painted board's. */
function finishMaterial(finish: PieceFinish) {
  return new THREE.MeshPhysicalMaterial({
    map: pieceTexture(finish),
    color: finish.grain ? "#ffffff" : finish.color,
    roughness: finish.roughness,
    metalness: finish.metalness ?? 0,
    clearcoat: Math.max(finish.gloss, 0.05),
    clearcoatRoughness: 0.25,
  });
}

/**
 * Repaints a marble piece: keeps the carving (normal map), shading (AO) and the shiny
 * metal bands, but swaps the marble colour for a lacquer or wood finish.
 */
function refinish(material: THREE.MeshStandardMaterial, finish: PieceFinish) {
  material.map = finish.grain ? pieceTexture(finish) : null;
  material.color.set(finish.grain ? "#ffffff" : finish.color);
  material.roughness = finish.roughness;
  material.needsUpdate = true;
}

/** Plain polished stone, for shapes without a surface of their own. */
const marble = (color: Color) => (color === "w" ? "#efece6" : "#33363b");

/** One piece's own copy (shared geometry and textures, its own materials) in a finish. */
export function clonePiece(color: Color, template: PieceTemplate, finish: PieceFinish | null): PieceMesh {
  const materials: THREE.MeshStandardMaterial[] = [];
  const dress = (mesh: THREE.Mesh, material: THREE.MeshStandardMaterial) => {
    material.envMapIntensity = 1.1;
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // Clicks hit the piece's simple hit-cylinder instead (much cheaper to raycast).
    mesh.raycast = () => {};
    materials.push(material);
  };
  if ("geometry" in template.source) {
    const mesh = new THREE.Mesh(template.source.geometry);
    const { paint } = template;
    const material = finishMaterial(finish ?? { color: paint ? "#ffffff" : marble(color), roughness: 0.2, gloss: 0.9 });
    if (!finish && paint) material.map = paint;
    dress(mesh, material);
    return { object: mesh, materials };
  }
  const object = template.source.node.clone(true);
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const material = (mesh.material as THREE.MeshStandardMaterial).clone();
    if ((material as THREE.MeshPhysicalMaterial).transmission > 0) cheapGlass(material as THREE.MeshPhysicalMaterial);
    else if (finish) refinish(material, finish);
    else {
      // The room gives polished gold little to reflect, so part of it is shaded like enamel; and the marble is lit up a little.
      material.metalness = 0.55;
      material.color.setScalar(color === "w" ? 1.7 : 1.35);
    }
    dress(mesh, material);
  });
  object.position.add(template.source.offset);
  const turned = new THREE.Group().add(object);
  turned.scale.setScalar(PIECE_SCALE);
  turned.rotation.y = template.source.turn;
  return { object: turned, materials };
}

const GLOW: Record<PieceState, { color: string; intensity: number }> = {
  idle: { color: "#000000", intensity: 0 },
  hover: { color: "#ffffff", intensity: 0.08 },
  selected: { color: palette.selection, intensity: 0.45 },
};

export function setPieceState(materials: THREE.MeshStandardMaterial[], state: PieceState, glow?: string) {
  const { color, intensity } = state === "idle" && glow ? { color: glow, intensity: 0.7 } : GLOW[state];
  for (const material of materials) {
    material.emissive.set(color);
    material.emissiveIntensity = intensity;
  }
}

/** The board: the model's own marble board, raycast off (a flat plane takes the clicks). */
export function cloneBoard(board: THREE.Object3D) {
  const object = board.clone(true);
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const material = (mesh.material as THREE.MeshStandardMaterial).clone();
    material.envMapIntensity = 1.1;
    mesh.material = material;
    mesh.receiveShadow = true;
    mesh.raycast = () => {};
  });
  return object;
}

/** A plain white texture, for untextured parts that share the textured shader. */
export const plainTexture = () => pieceTexture({ color: "#ffffff", roughness: 1, gloss: 0 });
