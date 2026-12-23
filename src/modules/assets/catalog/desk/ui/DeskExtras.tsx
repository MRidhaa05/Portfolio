"use client";

import { RoundedBox } from "@react-three/drei";
import { Model } from "../../../lib/Model";
import { preloadModel } from "../../../lib/models";
import { DESK } from "../lib/dimensions";

const FILE = "dualsense.glb";
preloadModel(FILE);

/** Where things sit on the desk top (desk space, metres; +z towards the chair). */
const CONTROLLER = { x: -0.69, z: -0.25, turn: 0.45 } as const;
/** How far it leans back, and how high its middle is with the tips of the grips on the desk (from the model's shape). */
const LEAN = 0.6;
const MIDDLE = 0.056;

/** A PS5 DualSense (downloaded model, life size) leaning on a small stand. Origin on the desk top. */
function GameController() {
  const black = <meshStandardMaterial color="#17181c" roughness={0.5} />;
  return (
    <group position={[CONTROLLER.x, DESK.height, CONTROLLER.z]} rotation-y={CONTROLLER.turn}>
      {/* Stand: weighted base, and a back rest */}
      <RoundedBox args={[0.1, 0.012, 0.09]} radius={0.005} position-y={0.006} castShadow receiveShadow>
        {black}
      </RoundedBox>
      <RoundedBox args={[0.06, 0.085, 0.01]} radius={0.004} position={[0, 0.041, 0.002]} rotation-x={-LEAN} castShadow>
        {black}
      </RoundedBox>
      <group position={[0, MIDDLE, 0.012]} rotation-x={-LEAN}>
        <Model file={FILE} rotationY={Math.PI} ground={false} />
      </group>
    </group>
  );
}

/** Things on the desk top besides the monitor and keyboard: the controller on its stand. */
export function DeskExtras() {
  return <GameController />;
}
