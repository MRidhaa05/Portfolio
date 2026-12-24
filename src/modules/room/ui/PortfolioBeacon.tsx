"use client";

import { Html } from "@react-three/drei";
import { useEffect, useState } from "react";
import { roomLayout } from "../config/layout";
import { useMenuStore } from "../model/menu.store";
import { useRoomStore } from "../model/room.store";

const desk = roomLayout.find((item) => item.id === "desk");

/**
 * A gentle floating pointer above the desk in the overview — "My portfolio" — so
 * visitors know where to go. Clicking it takes you to the desk.
 */
export function PortfolioBeacon() {
  const show = useRoomStore((s) => s.mode === "overview" && s.focusedId === null && !s.entering);
  const menuOpen = useMenuStore((s) => s.phase !== "closed");
  const focus = useRoomStore((s) => s.focus);
  // Mount the HTML a frame after the scene (React 19 races otherwise — see MusicTvScreen).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!desk || !ready) return null;
  const [x, , z] = desk.position;
  return (
    <Html position={[x - 0.1, 2.55, z + 0.2]} center zIndexRange={[8, 0]} style={{ visibility: show && !menuOpen ? "visible" : "hidden" }}>
      <button
        type="button"
        onClick={() => focus("desk")}
        className="flex animate-bounce flex-col items-center gap-0.5 rounded-full text-[11px] font-semibold text-white [animation-duration:2s]"
      >
        <span className="rounded-full bg-neutral-900/90 px-3 py-1 whitespace-nowrap shadow-lg ring-1 ring-white/20">My portfolio — click my computer</span>
        <span className="text-neutral-900/80">▼</span>
      </button>
    </Html>
  );
}
