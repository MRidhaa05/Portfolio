"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useReducedMotion } from "@/shared/three";
import { useRoomStore } from "../model/room.store";
import { SCREEN_ZOOM } from "./ScreenZoom";

/**
 * Fades to black as the camera goes into the computer screen, then opens the page.
 * (Lives outside the canvas so it can use the router.)
 */
export function ScreenFade() {
  const router = useRouter();
  const href = useRoomStore((s) => s.entering?.href ?? null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!href) return;
    router.prefetch(href);
    const total = reducedMotion ? 150 : (SCREEN_ZOOM.approach + SCREEN_ZOOM.push) * 1000;
    const timer = window.setTimeout(() => router.push(href), total);
    return () => window.clearTimeout(timer);
  }, [href, reducedMotion, router]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 bg-black transition-opacity ease-in"
      style={{
        opacity: href ? 1 : 0,
        transitionDuration: href ? `${SCREEN_ZOOM.push * 1000 + 200}ms` : "0ms",
        transitionDelay: href && !reducedMotion ? `${SCREEN_ZOOM.approach * 1000 - 200}ms` : "0ms",
      }}
    />
  );
}
