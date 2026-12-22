"use client";

import { OrbitControls } from "@react-three/drei";
import { Asset, getAsset, type AssetId } from "@/modules/assets";
import { SceneCanvas } from "@/shared/three";
import { StudioLights } from "./StudioLights";

export default function LabCanvas({ assetId }: { assetId: AssetId }) {
  const { viewpoint } = getAsset(assetId);
  return (
    <SceneCanvas camera={{ position: viewpoint.camera, fov: 40, near: 0.01, far: 50 }}>
      <color attach="background" args={["#e9e5de"]} />
      <StudioLights />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[2, 64]} />
        <meshStandardMaterial color="#e9e4dc" roughness={0.9} />
      </mesh>
      <Asset key={assetId} id={assetId} active />
      <OrbitControls target={viewpoint.target} makeDefault enableDamping />
    </SceneCanvas>
  );
}
