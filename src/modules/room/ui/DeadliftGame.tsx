"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type * as THREE from "three";
import { Barbell } from "@/modules/assets";
import { useReducedMotion } from "@/shared/three";
import { DEADLIFT, drainRate } from "../config/deadlift";
import { roomLayout } from "../config/layout";
import { deadliftLive, useDeadliftStore } from "../model/deadlift.store";
import { liftFactors } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";

const platform = roomLayout.find((i) => i.id === DEADLIFT.itemId);
const ORIGIN = platform?.position ?? [0, 0, 0];
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

/**
 * The deadlift game in the scene: while the platform is in focus, it runs the set —
 * get set up, grind (the ring drains; Space fills it, see DeadliftHud), and when the
 * ring is full, pull to lockout, hold, lower, next rep (heavier and harder). It moves
 * the bar (the platform hides its own while in focus) and tells the avatar where to
 * be (deadliftLive.lift).
 */
export function DeadliftGame() {
  const active = useRoomStore((s) => s.focusedId === DEADLIFT.itemId && s.entering === null);
  const bar = useRef<THREE.Group>(null);
  const timer = useRef(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!active) return;
    useDeadliftStore.getState().startSet();
    deadliftLive.power = 0;
    timer.current = 0;
  }, [active]);

  useFrame((_, rawDelta) => {
    if (!active || !bar.current) return;
    const dt = Math.min(rawDelta, 0.1);
    const game = useDeadliftStore.getState();
    const r = game.reps;
    timer.current += dt;
    const t = timer.current;
    const next = (phase: typeof game.phase) => {
      game.setPhase(phase);
      timer.current = 0;
    };

    // Depth of the lift (1 = bar on the floor) and how far the bar has left the floor.
    let depth = 1;
    let strain = 0;
    switch (game.phase) {
      case "setup":
        if (t > DEADLIFT.setupTime) next("grind");
        break;
      case "grind":
        // Full ring (from the last press) → lift; otherwise it keeps draining.
        if (deadliftLive.power >= 1) {
          deadliftLive.power = 1;
          next("pull");
        } else deadliftLive.power = Math.max(0, deadliftLive.power - drainRate(r) * liftFactors().drain * dt);
        strain = deadliftLive.power;
        break;
      case "pull": {
        const k = Math.min(1, t / (DEADLIFT.pullTime + DEADLIFT.pullTimePerRep * r));
        depth = 1 - easeInOut(k);
        strain = 1;
        if (k >= 1) next("lockout");
        break;
      }
      case "lockout":
        depth = 0;
        if (t > DEADLIFT.lockoutTime) next("lower");
        break;
      case "lower": {
        const k = Math.min(1, t / DEADLIFT.lowerTime);
        depth = easeInOut(k);
        if (k >= 1) {
          game.finishRep();
          deadliftLive.power = 0;
          next("grind");
        }
        break;
      }
    }

    // While grinding, the bar just starts to break off the floor and the body shakes
    // with the effort (more as the weight goes up).
    const breakOff = game.phase === "grind" ? strain * 0.035 : 0;
    const shake = reducedMotion ? 0 : strain * Math.min(1, 0.3 + r * 0.08) * 0.004 * Math.sin(t * 55);
    const barY = DEADLIFT.floor + DEADLIFT.barRest + (DEADLIFT.barLockout - DEADLIFT.barRest) * (1 - depth) + breakOff + shake;
    const [ox, oy, oz] = ORIGIN;
    const z = oz + DEADLIFT.barZ;
    bar.current.position.set(ox, oy + barY - DEADLIFT.barRest - 0.01, z);

    const lift = deadliftLive.lift;
    lift.depth = Math.max(0, depth - breakOff * 1.5);
    // Hand targets are the bar itself: the avatar wraps its fists round it (see avatar pose).
    const barCentreY = oy + barY - 0.01;
    // The avatar faces +z, so its left hand is on +x.
    lift.hands.left[0] = ox + DEADLIFT.grip;
    lift.hands.right[0] = ox - DEADLIFT.grip;
    lift.hands.left[1] = lift.hands.right[1] = barCentreY;
    lift.hands.left[2] = lift.hands.right[2] = z;
  });

  if (!active) return null;
  return (
    <group ref={bar}>
      <Barbell position={[0, 0, 0]} />
    </group>
  );
}
