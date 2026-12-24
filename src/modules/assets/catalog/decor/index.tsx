import type * as THREE from "three";
import { Model, type ModelFit } from "../../lib/Model";
import { preloadModel, tint } from "../../lib/models";
import type { AssetDefinition } from "../../model/types";
import type { Vec3 } from "@/shared/three";
import { Curtains, CURTAINS } from "./Curtains";
import { Mirror, MIRROR } from "./Mirror";

type Restyle = (m: THREE.MeshStandardMaterial) => void;

/** A simple decorative model: sized in metres, not clickable. */
function decor(def: {
  name: string;
  description: string;
  file: string;
  fit: ModelFit;
  size: Vec3;
  rotationY?: number;
  restyle?: Restyle;
  solid?: boolean;
  extra?: React.ReactNode;
  credit?: string;
}): AssetDefinition {
  preloadModel(def.file);
  const Component = () => (
    <Model file={def.file} fit={def.fit} rotationY={def.rotationY} restyle={def.restyle}>
      {def.extra}
    </Model>
  );
  return {
    name: def.name,
    category: "furniture",
    description: def.description,
    size: def.size,
    viewpoint: { camera: [1.2, 1.3, 1.6], target: [0, def.size[1] / 2, 0] },
    focusable: false,
    solid: def.solid ?? true,
    credit: def.credit ?? "quaternius",
    Component,
  };
}

const glow = (color: string, intensity: number): Restyle => (m) => {
  if (/light|white/i.test(m.name)) {
    m.emissive.set(color);
    m.emissiveIntensity = intensity;
  }
};

export const snakePlantAsset = decor({
  name: "Snake plant",
  description: "Tall snake plant in a black pot.",
  file: "plant-snake.glb",
  fit: { height: 1.0 },
  size: [0.36, 1.0, 0.36],
});

export const aloePlantAsset = decor({
  name: "Aloe plant",
  description: "Aloe in a white square pot.",
  file: "plant-aloe.glb",
  credit: "plantAloe",
  fit: { height: 0.85 },
  size: [0.42, 0.85, 0.36],
});

export const floorLampAsset = decor({
  name: "Floor lamp",
  description: "Slim floor lamp with a warm shade.",
  file: "floor-lamp.glb",
  fit: { height: 1.6 },
  size: [0.3, 1.6, 0.3],
  restyle: glow("#ffd9a0", 1.6),
  extra: <pointLight position={[0, 1.45, 0]} intensity={0.9} distance={4} decay={2} color="#ffd29a" />,
});

export const nightstandAsset = decor({
  name: "Nightstand",
  description: "Dark wood nightstand with a desk lamp.",
  file: "nightstand.glb",
  fit: { height: 0.55 },
  size: [0.55, 0.9, 0.55],
  restyle: (m) => {
    if (m.name === "Wood") tint(m, "#4a3a2c", 0.7, 0);
  },
  extra: (
    <>
      {/* Head turned towards the bed and the room (not the wall). */}
      <Model file="desk-lamp.glb" fit={{ height: 0.42 }} position={[0.05, 0.55, -0.08]} rotationY={-Math.PI / 4} restyle={glow("#ffe2b0", 1.2)} />
      <pointLight position={[-0.1, 0.85, 0.1]} intensity={0.5} distance={3} decay={2} color="#ffd8a8" />
    </>
  ),
});
preloadModel("desk-lamp.glb");

export const curtainsAsset: AssetDefinition = {
  name: "Curtains",
  category: "furniture",
  description: "Long navy curtains drawn back either side of the window.",
  credit: "quaternius",
  size: [CURTAINS.width, CURTAINS.height, 0.2],
  viewpoint: { camera: [0, 1.5, 3], target: [0, 1.5, 0] },
  focusable: false,
  solid: false,
  Component: Curtains,
};

export const roundRugAsset = decor({
  name: "Round rug",
  description: "Round two-tone rug.",
  file: "rug-round.glb",
  credit: "rugRound",
  fit: { width: 2.0, depth: 2.0, height: 0.008, uniform: false }, // (the model is 2 cm thick: feet would sink in)
  size: [2.0, 0.01, 2.0],
  solid: false,
  restyle: (m) => tint(m, m.name === "carpetDarker" ? "#2b3550" : "#3d4a68", 1, 0),
});

export const gymMatAsset = decor({
  name: "Exercise mat",
  description: "Exercise mat for stretching and core work.",
  file: "gym-mat.glb",
  credit: "gymMat",
  fit: { width: 0.65 },
  size: [0.65, 0.03, 1.4],
  solid: false,
  restyle: (m) => tint(m, "#36506a", 0.9, 0),
});

export const mirrorAsset: AssetDefinition = {
  name: "Mirror",
  category: "furniture",
  description: "Full-length leaning mirror in a slim black aluminium frame. Check your outfit after a change.",
  size: [MIRROR.width, MIRROR.height, 0.25],
  viewpoint: { camera: [0.45, 1.15, 3.1], target: [0, 0.9, 0] },
  hint: "Your reflection — change outfits at the wardrobe",
  action: "Check your outfit",
  Component: Mirror,
};
