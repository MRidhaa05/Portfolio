import { useCursor } from "@react-three/drei";
import { useState } from "react";
import type { ThreeEvent } from "@react-three/fiber";

/**
 * Hover state + pointer cursor for anything clickable in a 3D scene.
 * Spread `handlers` onto a mesh or group.
 */
export function useHoverCursor(enabled = true) {
  const [hovered, setHovered] = useState(false);
  useCursor(enabled && hovered);
  const handlers = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      setHovered(true);
    },
    onPointerOut: () => setHovered(false),
  };
  return { hovered: enabled && hovered, handlers };
}
