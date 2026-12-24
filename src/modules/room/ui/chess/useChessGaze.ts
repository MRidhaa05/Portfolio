import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { chess } from "@/modules/assets";
import { stationOf } from "../../lib/station";

const board = new THREE.Vector3();
const spot = new THREE.Vector3();

/**
 * Where your character looks at the chess table: over the board, resting on one spot and
 * then another, and now and then up at you (more often while it's your move).
 */
export function useChessGaze(active: boolean) {
  const gaze = useRef<THREE.Vector3 | null>(null);
  const until = useRef(0);
  const atYou = useRef(false);

  useFrame(({ camera, clock }) => {
    if (!active) {
      gaze.current = null;
      return;
    }
    const now = clock.elapsedTime;
    if (!gaze.current) {
      // You've just sat down: he looks up.
      gaze.current = new THREE.Vector3();
      atYou.current = true;
      until.current = now + 2.6;
    }
    if (now > until.current) {
      const s = chess.useChessStore.getState();
      const his = chess.hisTurn(s) || !!s.hand;
      atYou.current = !atYou.current && Math.random() < (his ? 0.12 : 0.45);
      until.current = now + (atYou.current ? 1.2 + Math.random() * 1.6 : 1 + Math.random() * 2.2);
      board.set(...stationOf("chess")!.focus);
      spot.set((Math.random() - 0.5) * 0.3, 0.02, (Math.random() - 0.5) * 0.3).add(board);
    }
    gaze.current.lerp(atYou.current ? camera.position : spot, 0.25);
  });
  return gaze;
}
