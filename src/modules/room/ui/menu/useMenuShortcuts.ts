"use client";

import { useEffect } from "react";
import { useMenuStore } from "../../model/menu.store";
import { closeSystemMenu, openSystemMenu } from "./actions";

/** Pixels a "swipe down" has to travel, and how quickly (ms). */
const SWIPE = { distance: 70, time: 700 };
const FLICK = { distance: 90, time: 600 };

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

/**
 * Ways to open the menu:
 * - press M (again, or Esc, to close),
 * - swipe down with two fingers (touch screens),
 * - hold the right mouse button and flick down (like the two-finger swipe, with a mouse).
 */
export function useMenuShortcuts(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const menu = useMenuStore.getState();
      if (event.code === "KeyM" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && !isTyping(event.target)) {
        event.preventDefault();
        if (menu.phase === "open") closeSystemMenu();
        else openSystemMenu();
      } else if (event.key === "Escape" && menu.phase === "open") {
        // Handled here first, so Esc doesn't also leave a close-up behind the menu.
        event.preventDefault();
        event.stopImmediatePropagation();
        if (menu.confirm) menu.setConfirm(null);
        else closeSystemMenu(false);
      }
    };

    // Two-finger swipe down.
    let swipe: { x: number; y: number; spread: number; t: number } | null = null;
    const measure = (touches: TouchList) => {
      const [a, b] = [touches[0], touches[1]];
      return {
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
        spread: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      };
    };
    const onTouchStart = (event: TouchEvent) => {
      swipe = event.touches.length === 2 ? { ...measure(event.touches), t: performance.now() } : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!swipe || event.touches.length !== 2) return;
      if (performance.now() - swipe.t > SWIPE.time) {
        swipe = null;
        return;
      }
      const now = measure(event.touches);
      // Both fingers moving down together — not a pinch.
      if (now.y - swipe.y > SWIPE.distance && Math.abs(now.x - swipe.x) < 60 && Math.abs(now.spread - swipe.spread) < 45) {
        swipe = null;
        openSystemMenu();
      }
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) swipe = null;
    };

    // Right mouse button held + flick down.
    let flick: { dy: number; t: number } | null = null;
    let swallowContextMenu = false;
    const onMouseDown = (event: MouseEvent) => {
      if (event.button === 2) flick = { dy: 0, t: performance.now() };
    };
    const onMouseMove = (event: MouseEvent) => {
      if (!flick) return;
      if (!(event.buttons & 2) || performance.now() - flick.t > FLICK.time) {
        flick = null;
        return;
      }
      flick.dy += event.movementY;
      if (flick.dy > FLICK.distance) {
        flick = null;
        swallowContextMenu = true;
        openSystemMenu();
      }
    };
    const onMouseUp = (event: MouseEvent) => {
      if (event.button === 2) flick = null;
    };
    const onContextMenu = (event: MouseEvent) => {
      // No browser menu over the 3D room (right-drag is the menu gesture there).
      if (swallowContextMenu || event.target instanceof HTMLCanvasElement) event.preventDefault();
      swallowContextMenu = false;
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("contextmenu", onContextMenu);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, [enabled]);
}
