import type { ThreeEvent } from "@react-three/fiber";

/**
 * True when a click was a real tap and not the end of a camera drag.
 * Use it at the top of every 3D onClick handler.
 */
export function isTap(event: ThreeEvent<MouseEvent>, tolerancePx = 6) {
  return event.delta <= tolerancePx;
}
