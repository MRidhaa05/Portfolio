"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, type PerspectiveCamera } from "three";
import { OVERVIEW_FOV } from "../config/room";
import { useMenuStore } from "../model/menu.store";
import { useRoomStore } from "../model/room.store";

/** Matches the panel in WardrobeOverlay: 360 px beside you on wide screens, the lower half on narrow ones. */
const WIDE_FROM = 768;
const PANEL_WIDTH = 392;
interface Shift {
  /** How far the picture moves left and up (pixels). */
  x: number;
  y: number;
  /** Field of view (degrees). */
  fov: number;
}
const NONE: Shift = { x: 0, y: 0, fov: OVERVIEW_FOV };

function framing(width: number, height: number): Shift {
  if (width >= WIDE_FROM) return { x: PANEL_WIDTH / 2, y: 0, fov: OVERVIEW_FOV };
  // Head to toe in the space between the buttons and the panel.
  return { x: -height * 0.035, y: height * 0.19, fov: 62 };
}

/**
 * Slides the picture aside while the wardrobe panel is open, so you stay in the part of
 * the screen it leaves free (whichever way the camera is orbited).
 */
export function WardrobeFraming() {
  const getThree = useThree((s) => s.get);
  const shift = useRef({ ...NONE });

  useFrame(({ camera, size: { width, height } }, delta) => {
    const { focusedId, mode } = useRoomStore.getState();
    const view = camera as PerspectiveCamera;
    const s = shift.current;
    const still = s.x === 0 && s.y === 0 && s.fov === OVERVIEW_FOV;
    const open = focusedId === "wardrobe" && useMenuStore.getState().phase === "closed";
    if (!open && still) return;
    // Walking off: that camera sets its own field of view, so just let go.
    if (mode !== "overview") {
      Object.assign(s, NONE);
      return view.clearViewOffset();
    }
    const to = open ? framing(width, height) : NONE;
    const dt = Math.min(delta, 0.05);
    const ease = (from: number, target: number, close: number) => (Math.abs(target - from) < close ? target : MathUtils.damp(from, target, 5, dt));
    s.x = ease(s.x, to.x, 0.5);
    s.y = ease(s.y, to.y, 0.5);
    s.fov = ease(s.fov, to.fov, 0.05);
    view.fov = s.fov;
    if (s.x === 0 && s.y === 0) {
      view.clearViewOffset();
      view.updateProjectionMatrix();
    } else view.setViewOffset(width, height, s.x, s.y, width, height);
  });

  useEffect(() => () => (getThree().camera as PerspectiveCamera).clearViewOffset(), [getThree]);
  return null;
}
