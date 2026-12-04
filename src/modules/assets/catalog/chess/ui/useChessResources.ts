import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { createWoodTexture, palette } from "@/shared/three";
import { MODELS, preloadModel } from "../../../lib/models";
import type { PieceType, Side } from "../lib/board";
import type { PieceFinish } from "../lib/themes";

/** "A Beautiful Game" marble chess set (see shared/config/credits.ts). */
export const CHESS_MODEL = "chess-set.glb";
preloadModel(CHESS_MODEL);

export type PieceLook = "idle" | "hover" | "selected";

/** A piece as it comes out of the model: base centred on the origin, standing on y = 0 (model scale). */
export interface PieceTemplate {
  /** The model's own node (cloned per piece). */
  node: THREE.Object3D;
  /** Moves the node so its base is centred on the origin. */
  offset: THREE.Vector3;
  height: number;
  radius: number;
}

export type PieceTemplates = Record<Side, Record<PieceType, PieceTemplate>>;

/** Node names in chess-set.glb. Pawns are a body with a glass top as its child. */
const NODE: Record<PieceType, string> = {
  king: "King",
  queen: "Queen",
  rook: "Castle",
  bishop: "Bishop",
  knight: "Knight",
  pawn: "Pawn_Body",
};
const SUFFIX: Record<Side, string> = { white: "W", black: "B" };
const PIECE_TYPES = Object.keys(NODE) as PieceType[];

const box = new THREE.Box3();
const size = new THREE.Vector3();

function findNode(scene: THREE.Object3D, type: PieceType, side: Side) {
  const name = `${NODE[type]}_${SUFFIX[side]}`;
  const node = scene.getObjectByName(name) ?? scene.getObjectByName(`${name}1`);
  if (!node) throw new Error(`chess-set.glb has no node "${name}"`);
  return node;
}

/** The board and one template per piece, read once from the model. */
export function useChessModel() {
  const { scene } = useGLTF(`${MODELS}/${CHESS_MODEL}`, false);
  return useMemo(() => {
    scene.updateMatrixWorld(true);
    const templates = {} as PieceTemplates;
    for (const side of ["white", "black"] as const) {
      templates[side] = {} as Record<PieceType, PieceTemplate>;
      for (const type of PIECE_TYPES) {
        const node = findNode(scene, type, side);
        box.setFromObject(node).getSize(size);
        const centre = box.getCenter(new THREE.Vector3());
        // The clone keeps the node's own local transform; this moves it off the square it
        // stood on in the model so its base is centred on the origin.
        const parent = new THREE.Vector3().setFromMatrixPosition(node.parent!.matrixWorld);
        templates[side][type] = {
          node,
          offset: new THREE.Vector3(-centre.x, -box.min.y, -centre.z).add(parent),
          height: size.y,
          radius: Math.max(size.x, size.z) / 2,
        };
      }
    }
    const board = scene.getObjectByName("Chessboard")!;
    return { templates, board };
  }, [scene]);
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

/** Wood grain for wooden pieces, made once per finish and shared. */
const woodTextures = new Map<PieceFinish, THREE.Texture>();
function woodTexture(finish: PieceFinish) {
  let texture = woodTextures.get(finish);
  if (!texture) {
    texture = createWoodTexture({ base: finish.color, grain: finish.wood!.grain, seed: finish.wood!.seed, density: 30, size: 512 });
    woodTextures.set(finish, texture);
  }
  return texture;
}

/**
 * Repaints a marble piece: keeps the carving (normal map), shading (AO) and the shiny
 * metal bands, but swaps the marble colour for a lacquer or wood finish.
 */
function refinish(material: THREE.MeshStandardMaterial, finish: PieceFinish) {
  material.map = finish.wood ? woodTexture(finish) : null;
  material.color.set(finish.wood ? "#ffffff" : finish.color);
  material.roughness = finish.roughness;
  material.needsUpdate = true;
}

/**
 * One piece's own copy of the model (shared geometry and textures, its own materials),
 * optionally refinished for a theme.
 */
export function clonePiece(template: PieceTemplate, finish?: PieceFinish | null): PieceMesh {
  const object = template.node.clone(true);
  const materials: THREE.MeshStandardMaterial[] = [];
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const material = (mesh.material as THREE.MeshStandardMaterial).clone();
    if ((material as THREE.MeshPhysicalMaterial).transmission > 0) cheapGlass(material as THREE.MeshPhysicalMaterial);
    else if (finish) refinish(material, finish);
    material.envMapIntensity = 1.1;
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // Clicks hit the piece's simple hit-cylinder instead (much cheaper to raycast).
    mesh.raycast = () => {};
    materials.push(material);
  });
  object.position.add(template.offset);
  return { object, materials };
}

const GLOW: Record<PieceLook, { color: string; intensity: number }> = {
  idle: { color: "#000000", intensity: 0 },
  hover: { color: "#ffffff", intensity: 0.08 },
  selected: { color: palette.selection, intensity: 0.45 },
};

export function setPieceLook(materials: THREE.MeshStandardMaterial[], look: PieceLook) {
  const { color, intensity } = GLOW[look];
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
