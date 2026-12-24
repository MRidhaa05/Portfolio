import type { VRM } from "@pixiv/three-vrm";
import * as THREE from "three";
import { AVATAR } from "../config/avatar";
import { PIECES, type Look, type Piece } from "../config/clothes";
import { paintFabric } from "./fabric";
import { showBareFeet } from "./feet";
import { isBarefoot, mainColour } from "./look";

interface ToonLike extends THREE.Material {
  map?: THREE.Texture | null;
  color?: THREE.Color;
  shadeColorFactor?: THREE.Color;
  isMToonMaterial?: boolean;
  isOutline?: boolean;
  shadingToonyFactor?: number;
  shadingShiftFactor?: number;
  giEqualizationFactor?: number;
  matcapFactor?: THREE.Color;
  parametricRimColorFactor?: THREE.Color;
  rimLightingMixFactor?: number;
  outlineWidthFactor?: number;
  outlineColorFactor?: THREE.Color;
  outlineLightingMixFactor?: number;
}

function materialsOf(object: THREE.Object3D): ToonLike[] {
  const mesh = object as THREE.Mesh;
  if (!mesh.isMesh) return [];
  return (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as ToonLike[];
}

/**
 * Turns VRoid's soft, semi-realistic shading into a flat "animated" look:
 * crisp cel shading, flat ambient light, no shiny matcap/rim, bold ink outlines.
 * Also makes skin and clothes double-sided so you can never see through the body.
 */
export function applyAnimeStyle(vrm: VRM) {
  const { style } = AVATAR;
  vrm.scene.traverse((object) => {
    for (const m of materialsOf(object)) {
      if (!m.isMToonMaterial) continue;
      const isFaceDetail = /_(FACE|EYE)\b|Eye|Brow|Mouth|Lash|line/i.test(m.name) && !/Face_00_SKIN/i.test(m.name);
      if (m.isOutline) {
        const hair = /hair/i.test(m.name);
        m.outlineWidthFactor = hair ? style.hairOutlineWidth : style.outlineWidth;
        m.outlineColorFactor?.set(style.outlineColor);
        m.outlineLightingMixFactor = 0;
        continue;
      }
      if (!isFaceDetail) {
        m.shadingToonyFactor = style.toony;
        m.shadingShiftFactor = style.shadeShift;
      }
      m.giEqualizationFactor = style.flatAmbient;
      m.matcapFactor?.setRGB(0, 0, 0);
      m.parametricRimColorFactor?.setRGB(0, 0, 0);
      m.rimLightingMixFactor = 0;
      if (/SKIN|CLOTH/i.test(m.name)) m.side = THREE.DoubleSide;
      // Cut-out materials (hair strands, lace) get smooth, anti-aliased edges instead of jaggies.
      if (m.alphaTest > 0) m.alphaToCoverage = true;
      m.needsUpdate = true;
    }
  });
}

/**
 * Re-tints a hair texture to a new colour while keeping its strand detail:
 * every pixel's brightness becomes a shade of the target colour.
 */
function recolourTexture(texture: THREE.Texture, target: THREE.Color): THREE.Texture {
  const image = texture.image as CanvasImageSource & { width: number; height: number };
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return texture;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const [r, g, b] = [target.r, target.g, target.b].map((c) => c * 255);
  for (let i = 0; i < px.length; i += 4) {
    const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
    const k = 0.72 + Math.min(1, lum * 2.2) * 0.28; // keep strands visible, stay light
    px[i] = r * k;
    px[i + 1] = g * k;
    px[i + 2] = b * k;
  }
  ctx.putImageData(data, 0, 0);
  const recoloured = new THREE.CanvasTexture(canvas);
  recoloured.colorSpace = texture.colorSpace;
  recoloured.flipY = texture.flipY;
  recoloured.wrapS = texture.wrapS;
  recoloured.wrapT = texture.wrapT;
  return recoloured;
}

/** Applies `AVATAR.look` (white hair, outfit colours) to a freshly loaded VRM. */
export function applyLook(vrm: VRM) {
  const { hairColor, hairShade, outfitTint } = AVATAR.look;
  vrm.scene.traverse((object) => {
    for (const material of materialsOf(object)) {
      const tint = Object.entries(outfitTint).find(([part]) => material.name.toLowerCase().includes(part.toLowerCase()));
      if (!tint) continue;
      material.color?.set(tint[1]);
      material.shadeColorFactor?.set(new THREE.Color(tint[1]).multiplyScalar(0.55));
    }
  });
  if (!hairColor) return;
  const target = new THREE.Color(hairColor).convertLinearToSRGB();
  const done = new Map<THREE.Texture, THREE.Texture>();
  vrm.scene.traverse((object) => {
    for (const material of materialsOf(object)) {
      if (!/hair/i.test(material.name) || material.isOutline) continue;
      if (material.map) {
        const source = material.map;
        if (!done.has(source)) done.set(source, recolourTexture(source, target));
        material.map = done.get(source)!;
      }
      material.color?.set("#ffffff");
      material.shadeColorFactor?.set(hairShade);
      material.needsUpdate = true;
    }
  });
}

// --- Outfits -------------------------------------------------------------------

type OutfitMaterial = ToonLike & {
  shadeMultiplyTexture?: THREE.Texture | null;
  userData: {
    originalMap?: THREE.Texture | null;
    originalShadeMap?: THREE.Texture | null;
    originalShade?: THREE.Color;
    originalColor?: THREE.Color;
  };
};

/** VRoid material-name parts for each piece of clothing. */
const MATERIALS: Record<Piece, RegExp> = { top: /tops/i, bottom: /bottoms/i, shoes: /shoes/i };

/**
 * Dresses the avatar: repaints its clothes in the look's designs and colours. A plain
 * piece without a colour gets the model's own fabric back (the originals are kept).
 */
export function dressAvatar(vrm: VRM, look: Look) {
  const barefoot = isBarefoot(look);
  showBareFeet(vrm, barefoot);
  vrm.scene.traverse((object) => {
    for (const base of materialsOf(object)) {
      const material = base as OutfitMaterial;
      const piece = PIECES.find((p) => MATERIALS[p].test(material.name));
      if (!piece || material.isOutline || (piece === "shoes" && barefoot)) continue;
      if (!("originalMap" in material.userData)) {
        material.userData.originalMap = material.map ?? null;
        material.userData.originalShadeMap = material.shadeMultiplyTexture ?? null;
        material.userData.originalShade = material.shadeColorFactor?.clone();
        material.userData.originalColor = material.color?.clone();
      }
      const { originalMap, originalShadeMap, originalShade, originalColor } = material.userData;
      const style = look[piece];
      if (style.design === "plain" && style.color === null) {
        material.map = originalMap ?? null;
        if ("shadeMultiplyTexture" in material) material.shadeMultiplyTexture = originalShadeMap ?? null;
        if (originalShade) material.shadeColorFactor?.copy(originalShade);
        if (originalColor) material.color?.copy(originalColor);
      } else {
        const painted = originalMap ? paintFabric(originalMap, piece, style) : null;
        material.map = painted;
        // The model's own colour factor may darken the fabric: the paint replaces it.
        material.color?.set(painted ? "#ffffff" : mainColour(piece, style));
        // The shaded side is the same print, darker (never a tint of one colour over the print).
        if (originalShadeMap) material.shadeMultiplyTexture = painted;
        material.shadeColorFactor?.set(originalShadeMap && painted ? "#a3a3ad" : mainColour(piece, style)).multiplyScalar(originalShadeMap ? 1 : 0.55);
      }
      material.needsUpdate = true;
    }
  });
}
