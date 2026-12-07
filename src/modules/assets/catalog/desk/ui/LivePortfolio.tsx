"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/** The page is laid out at this width in CSS pixels (a desktop layout), then scaled onto the glass. */
const PAGE_WIDTH = 1280;
/** Show the live page when the camera is this close to the screen (metres) and in front of it. */
const SHOW_WITHIN = 1.75;
/** Wait this long after the room appears before loading the page, so the room loads first. */
const LOAD_DELAY_MS = 2500;

const here = new THREE.Vector3();
const facing = new THREE.Vector3();
const toCamera = new THREE.Vector3();

interface LivePortfolioProps {
  /** Picture size on the monitor (metres). */
  width: number;
  height: number;
  /** The page to show. */
  src: string;
}

/**
 * Your real portfolio page, live on the monitor (an iframe placed on the glass).
 * It fades in when you're close and in front of the screen (sitting at the desk,
 * or flying into it) — there nothing can stand between you and the screen, and the
 * page is drawn over the 3D scene, so it must not show where something could. From
 * further away the monitor's picture texture shows instead. Clicks pass through to
 * the screen underneath (which opens the full page).
 */
export function LivePortfolio({ width, height, src }: LivePortfolioProps) {
  const [load, setLoad] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoad(true), LOAD_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const anchor = useRef<THREE.Group>(null);
  const page = useRef<HTMLDivElement>(null);
  useFrame(({ camera }) => {
    const el = page.current;
    const group = anchor.current;
    if (!el || !group) return;
    group.getWorldPosition(here);
    facing.set(0, 0, 1).transformDirection(group.matrixWorld);
    toCamera.copy(camera.position).sub(here);
    const distance = toCamera.length();
    const show = loaded && distance < SHOW_WITHIN && toCamera.dot(facing) > 0.35 * distance;
    const opacity = show ? "1" : "0";
    if (el.style.opacity !== opacity) {
      el.style.opacity = opacity;
      // Fully hidden after the fade, so the browser stops painting the page.
      if (show) el.style.visibility = "visible";
      else window.setTimeout(() => el.style.opacity === "0" && (el.style.visibility = "hidden"), 400);
    }
  });

  const pageHeight = Math.round((PAGE_WIDTH * height) / width);
  return (
    <group ref={anchor} position-z={0.0015}>
      {load && (
        <Html transform distanceFactor={(400 * width) / PAGE_WIDTH} zIndexRange={[4, 0]} pointerEvents="none">
          <div
            ref={page}
            style={{ width: PAGE_WIDTH, height: pageHeight, opacity: 0, visibility: "hidden", transition: "opacity 350ms ease", pointerEvents: "none" }}
          >
            <iframe
              title="My portfolio"
              src={src}
              tabIndex={-1}
              aria-hidden
              onLoad={() => setLoaded(true)}
              style={{ width: "100%", height: "100%", border: 0, background: "#f6f4f0", pointerEvents: "none" }}
            />
          </div>
        </Html>
      )}
    </group>
  );
}
