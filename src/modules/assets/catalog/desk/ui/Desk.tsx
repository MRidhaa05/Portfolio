"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useDisposable } from "@/shared/three";
import { FlatScreen } from "../../../lib/FlatScreen";
import { Model } from "../../../lib/Model";
import { preloadModel, tint } from "../../../lib/models";
import type { AssetProps } from "../../../model/types";
import { DESK, MOUSE, WALL_TV } from "../lib/dimensions";
import { createTvTexture } from "../lib/tvTexture";
import { DESK_MAT, DeskMat } from "./DeskMat";
import { GamingMouse } from "./GamingMouse";
import { DeskExtras } from "./DeskExtras";
import { PortfolioMonitor } from "./PortfolioMonitor";

// --- The "Standing Desk" model from the Office Pack -------------------------------
// An L-shaped sit-stand desk with dual monitors on an arm, a desk phone, notebook,
// mug of pens, a drink, mouse and mouse pad. It faces -Z at standing height: we turn it
// round, put it in sit mode (legs lowered, everything on it lowered with them), swap
// its keyboard for the RGB one and its monitor arm for a single monitor on a stand.
const FILE = "standing-desk.glb";
const STANDING_TOP = 0.942;
const LOWER = STANDING_TOP - DESK.height;
// Main-top centre in the model's own coordinates (after the half turn it lands on the origin).
const MAIN_CENTRE = { x: -0.456, z: -6.3215 } as const;
const HIDDEN = (name: string) =>
  name === "Keyboard" || // replaced by the mechanical keyboard
  name.startsWith("Mouse") || // its mouse and pad sat far out on the return: replaced by GamingMouse
  // The dual-monitor arm (and its keyboard tray): replaced by one monitor on a stand
  // (PortfolioMonitor). three.js loads "Dual Monitors…" as "Dual_Monitors…".
  /^Dual[ _]Monitors/.test(name) ||
  /^(Office[ _]Phone|Mug[ _]With|Notebook)/.test(name) || // replaced by the PS5 controller on its stand (DeskExtras) and the notebook (room/ui/notebook)
  name.startsWith("Calendar") || // makes room for the PC…
  name.startsWith("Soda"); // …and keeps the view of it clear

function prepare(root: THREE.Object3D) {
  const top = root.children[0] ?? root; // the file's RootNode
  for (const node of [...top.children]) {
    if (node.name === "Desk") {
      // Lower the legs. The desk node is rotated inside the file, so scaling its own Y
      // would squash it sideways: wrap it and scale the wrapper along the room's up axis.
      const lowered = new THREE.Group();
      lowered.name = "Desk (sit height)";
      lowered.scale.y = DESK.height / STANDING_TOP;
      top.add(lowered);
      lowered.add(node);
    } else {
      node.position.y -= LOWER; // everything on the desk comes down with it
    }
  }
  root.traverse((node) => {
    if (HIDDEN(node.name)) node.visible = false;
  });
}

const restyle = (m: THREE.MeshStandardMaterial) => {
  if (m.name === "BlackWood") tint(m, "#141518", 0.42, 0.05); // satin black top
  else if (/Steel/.test(m.name)) tint(m, "#1b1c1f", 0.35, 0.75);
  // Monitors and their arm: slim black bezels and a dark anodised arm instead of grey plastic.
  else if (m.name.startsWith("mat22")) tint(m, "#141519", 0.3, 0.6);
  else if (m.name.startsWith("mat23")) tint(m, "#0b0c0e", 0.25, 0.4);
  else m.roughness = Math.max(0.35, m.roughness);
};
preloadModel(FILE);

const KEYBOARD = { x: -0.07, z: 0.13 } as const;
const KEYBOARD_FILE = "keyboard-skiller.glb";
preloadModel(KEYBOARD_FILE);
/** Desk mat centre: from just left of the keyboard to just past the mouse. */
const MAT_X = 0.09;

/**
 * Standing desk (downloaded model) in sit mode, with one 27″ monitor showing your
 * portfolio (PortfolioMonitor), a mechanical keyboard and a 55″ TV on the wall above.
 * The PC is its own asset on the right-hand end. While focused, clicking the
 * monitor enters the portfolio.
 */
export function Desk({ active = false, onAction }: AssetProps) {
  const tvMap = useDisposable(createTvTexture);
  // RGB glow shared by the mouse and the desk mat's edge, slowly cycling the rainbow.
  const rgb = useDisposable(() => new THREE.MeshBasicMaterial({ toneMapped: false }));
  useFrame(({ clock }) => rgb.color.setHSL((clock.elapsedTime * 0.08) % 1, 0.9, 0.55));

  const [tx, ty, tz] = WALL_TV.center;
  const deskTop = DESK.height;
  const y = deskTop + DESK_MAT.thickness; // keyboard and mouse sit on the desk mat

  return (
    <group>
      <Model
        file={FILE}
        rotationY={Math.PI}
        ground={false}
        position={[MAIN_CENTRE.x, 0, MAIN_CENTRE.z]}
        prepare={prepare}
        restyle={restyle}
      />

      {/* The monitor with your portfolio on it */}
      <PortfolioMonitor active={active} onAction={onAction} />
      <DeskExtras />

      {/* 55″ flat-screen TV on the wall above */}
      <group position={[tx, ty, tz - 0.005]}>
        <FlatScreen width={WALL_TV.width} height={WALL_TV.height}>
          <mesh position-z={0.0004}>
            <planeGeometry args={[WALL_TV.width, WALL_TV.height]} />
            <meshBasicMaterial map={tvMap} toneMapped={false} color="#d8d8d8" />
          </mesh>
        </FlatScreen>
      </group>

      {/* One long desk mat under the keyboard and mouse */}
      <group position={[MAT_X, deskTop, MOUSE.z]}>
        <DeskMat glow={rgb} />
      </group>

      {/* Black RGB gaming mouse, right beside the keyboard */}
      <group position={[MOUSE.x, y, MOUSE.z]}>
        <GamingMouse rgb={rgb} />
      </group>

      {/* Mechanical keyboard (downloaded Sharkoon Skiller Mech model) */}
      <Model file={KEYBOARD_FILE} ground={false} position={[KEYBOARD.x, y, KEYBOARD.z]} />
    </group>
  );
}
