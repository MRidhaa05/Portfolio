import type { VRM } from "@pixiv/three-vrm";
import * as THREE from "three";
import { AVATAR } from "../config/avatar";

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
const fabricCache = new WeakMap<THREE.Texture, Map<string, THREE.Texture>>();

/**
 * Dyes a clothing texture: keeps the fabric's own light and shade (folds, seams,
 * prints) relative to its average brightness, but in the new colour. Works for
 * dark fabrics too, unlike multiplying the texture by a tint.
 */
function dyeTexture(texture: THREE.Texture, hex: string): THREE.Texture {
  let byColour = fabricCache.get(texture);
  if (!byColour) fabricCache.set(texture, (byColour = new Map()));
  const cached = byColour.get(hex);
  if (cached) return cached;
  const image = texture.image as CanvasImageSource & { width: number; height: number };
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return texture;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  // Average brightness of the visible fabric.
  let sum = 0;
  let n = 0;
  for (let i = 0; i < px.length; i += 16) {
    if (px[i + 3] < 8) continue;
    sum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    n++;
  }
  const mean = Math.max(4, sum / Math.max(1, n));
  const target = new THREE.Color(hex);
  const [r, g, b] = [target.r, target.g, target.b].map((c) => c * 255);
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    const k = Math.min(1.35, Math.max(0.35, 0.65 + 0.35 * (lum / mean)));
    px[i] = Math.min(255, r * k);
    px[i + 1] = Math.min(255, g * k);
    px[i + 2] = Math.min(255, b * k);
  }
  ctx.putImageData(data, 0, 0);
  const dyed = new THREE.CanvasTexture(canvas);
  dyed.colorSpace = texture.colorSpace;
  dyed.flipY = texture.flipY;
  dyed.wrapS = texture.wrapS;
  dyed.wrapT = texture.wrapT;
  byColour.set(hex, dyed);
  return dyed;
}

/** VRoid material-name parts for each piece of clothing. */
const PIECES = { top: /tops|onepiece/i, bottom: /bottoms/i, shoes: /shoes/i } as const;

/**
 * Dyes the avatar's clothes. `null` for a piece restores the model's own colour.
 * The original textures are kept, so outfits can be switched back and forth.
 */
export function dressAvatar(vrm: VRM, colours: Partial<Record<keyof typeof PIECES, string | null>>) {
  vrm.scene.traverse((object) => {
    for (const base of materialsOf(object)) {
      const material = base as OutfitMaterial;
      const piece = (Object.keys(PIECES) as (keyof typeof PIECES)[]).find((p) => PIECES[p].test(material.name));
      if (!piece || !(piece in colours)) continue;
      if (!("originalMap" in material.userData)) {
        material.userData.originalMap = material.map ?? null;
        material.userData.originalShadeMap = material.shadeMultiplyTexture ?? null;
        material.userData.originalShade = material.shadeColorFactor?.clone();
        material.userData.originalColor = material.color?.clone();
      }
      const colour = colours[piece];
      const original = material.userData.originalMap ?? null;
      if (!colour) {
        material.map = original;
        if ("shadeMultiplyTexture" in material) material.shadeMultiplyTexture = material.userData.originalShadeMap ?? null;
        if (material.userData.originalShade) material.shadeColorFactor?.copy(material.userData.originalShade);
        if (material.userData.originalColor) material.color?.copy(material.userData.originalColor);
      } else {
        material.map = original ? dyeTexture(original, colour) : null;
        // The model's own colour factor may darken the fabric (e.g. a black tee is a white
        // texture × black): the dye replaces it.
        material.color?.set("#ffffff");
        const shadeMap = material.userData.originalShadeMap;
        if (shadeMap) material.shadeMultiplyTexture = dyeTexture(shadeMap, colour);
        if (!original) material.color?.set(colour);

        material.shadeColorFactor?.set(new THREE.Color(colour).multiplyScalar(0.55));
      }
      material.needsUpdate = true;
    }
  });
}
