"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { siteConfig } from "@/shared/config";
import { isTap, useDisposable, useHoverCursor } from "@/shared/three";
import type { AssetProps } from "../../../model/types";
import { Model } from "../../../lib/Model";
import { preloadModel } from "../../../lib/models";
import { createCurvedPicture } from "../lib/curvedPicture";
import { DESK, SCREEN } from "../lib/dimensions";
import { createScreenTexture } from "../lib/screenTexture";

/** The page the monitor shows and opens. */
const PORTFOLIO_HREF = "/portfolio";
/** A picture of that page (`npm run screen` takes a new one). */
const PICTURE = "/screens/portfolio.jpg";
const MONITOR_FILE = "monitor-wide.glb";
preloadModel(MONITOR_FILE);
/** Where the model's origin is behind the group's (metres). */
const MODEL_Z = -0.0215;

/** The model's own glass, with a wallpaper on it, makes way for our picture. */
const hideGlass = (material: THREE.MeshStandardMaterial, mesh: THREE.Mesh) => {
  if (/screen/i.test(material.name)) mesh.visible = false;
};

/** The page's picture, or a drawing of the page until (or in case) it can't be loaded. */
function usePagePicture() {
  const drawing = useDisposable(() => createScreenTexture(siteConfig.name, siteConfig.role));
  const [picture, setPicture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let gone = false;
    let loaded: THREE.Texture | null = null;
    new THREE.TextureLoader()
      .loadAsync(PICTURE)
      .then((texture) => {
        if (gone) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 16;
        loaded = texture;
        setPicture(texture);
      })
      .catch(() => {});
    return () => {
      gone = true;
      loaded?.dispose();
    };
  }, []);
  return picture ?? drawing;
}

/**
 * The desk's ultrawide monitor (the downloaded "Wide Monitor" model), in desk space, with
 * your portfolio on its curved screen. While the desk is focused, clicking the screen flies
 * into it and opens the page.
 */
export function PortfolioMonitor({ active = false, onAction }: Pick<AssetProps, "active" | "onAction">) {
  const map = usePagePicture();
  const glass = useDisposable(createCurvedPicture);
  const screen = useRef<THREE.Mesh>(null);
  const { hovered, handlers } = useHoverCursor(active);

  const openPortfolio = (event: ThreeEvent<MouseEvent>) => {
    if (!active || !isTap(event) || !screen.current) return;
    event.stopPropagation();
    onAction?.({ type: "open", href: PORTFOLIO_HREF, object: screen.current });
  };

  const standDrop = SCREEN.center[1] - DESK.height; // picture centre → desk top

  return (
    <group position={SCREEN.center} rotation-y={SCREEN.yaw}>
      <Model file={MONITOR_FILE} ground={false} position={[0, -standDrop, MODEL_Z]} restyle={hideGlass} />
      <mesh ref={screen} geometry={glass} position-z={MODEL_Z} onClick={openPortfolio} {...handlers}>
        <meshBasicMaterial map={map} toneMapped={false} color={hovered ? "#ffffff" : "#e6e6e6"} />
      </mesh>
    </group>
  );
}
