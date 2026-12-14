"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { siteConfig } from "@/shared/config";
import { isTap, useDisposable, useHoverCursor } from "@/shared/three";
import type { AssetProps } from "../../../model/types";
import { Model } from "../../../lib/Model";
import { preloadModel } from "../../../lib/models";
import { DESK, SCREEN } from "../lib/dimensions";
import { createScreenTexture } from "../lib/screenTexture";
import { LivePortfolio } from "./LivePortfolio";

/** The page the monitor shows and opens. */
const PORTFOLIO_HREF = "/portfolio";
const MONITOR_FILE = "monitor-wide.glb";
preloadModel(MONITOR_FILE);

/**
 * The desk's ultrawide monitor (the downloaded "Wide Monitor" model), in desk space,
 * with your portfolio on screen (the live page up close, a picture of it from further away).
 * While the desk is focused, clicking the screen flies into it and opens the page.
 */
export function PortfolioMonitor({ active = false, onAction }: Pick<AssetProps, "active" | "onAction">) {
  const screenMap = useDisposable(() => createScreenTexture(siteConfig.name, siteConfig.role));
  const screen = useRef<THREE.Mesh>(null);
  const { hovered, handlers } = useHoverCursor(active);

  const openPortfolio = (event: ThreeEvent<MouseEvent>) => {
    if (!active || !isTap(event) || !screen.current) return;
    event.stopPropagation();
    onAction?.({ type: "open", href: PORTFOLIO_HREF, object: screen.current });
  };

  const { width, height } = SCREEN;
  const standDrop = SCREEN.center[1] - DESK.height; // picture centre → desk top

  return (
    <group position={SCREEN.center} rotation-y={SCREEN.yaw}>
      {/* The downloaded ultrawide monitor; its glass is 2 cm in front of its origin */}
      <Model file={MONITOR_FILE} ground={false} position={[0, -standDrop, -0.0215]} />

      {/* The picture (also what you click) and the live page over it up close */}
      <mesh ref={screen} position-z={0.001} onClick={openPortfolio} {...handlers}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={screenMap} toneMapped={false} color={hovered ? "#ffffff" : "#e6e6e6"} />
      </mesh>
      <LivePortfolio width={width} height={height} src={PORTFOLIO_HREF} />
    </group>
  );
}
