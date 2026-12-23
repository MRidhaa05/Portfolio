"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Dumbbell } from "@/modules/assets";
import { useReducedMotion } from "@/shared/three";
import { DUMBBELLS, drainRate, type DumbbellExercise } from "../config/dumbbells";
import { stationOf } from "../lib/station";
import { dumbbellLiftRef, dumbbellLive, useDumbbellStore } from "../model/dumbbell.store";
import { liftFactors } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";

const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
/** Shoulder to elbow, and elbow to wrist (a touch short of the real arm so it's always reachable). */
const ARM = { upper: 0.25, fore: 0.23 } as const;
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

// Scratch vectors (one game at a time).
const fwd = new THREE.Vector3();
const leftV = new THREE.Vector3();
const out = new THREE.Vector3();
const S = new THREE.Vector3();
const W = new THREE.Vector3();
const F = new THREE.Vector3();
const P = new THREE.Vector3();
const Wr = new THREE.Vector3();
const a = new THREE.Vector3();
const X = new THREE.Vector3();
const Z = new THREE.Vector3();
const basis = new THREE.Matrix4();

/** Wrist → centre of the closed fist (where the handle sits), along the fingers. */
const HAND_REACH = 0.075;

/**
 * Handle position, finger direction and palm direction for one arm at `k`
 * (0 = bottom of the rep, 1 = top). `out` points away from the body on that side.
 * Each pose places the wrist; the handle is then a hand's length further along the fingers.
 */
function armPose(exercise: DumbbellExercise, k: number) {
  switch (exercise) {
    case "curl":
    case "hammer": {
      // Elbow pinned by the side; the forearm swings up through ~125°.
      const angle = k * 2.18;
      a.copy(DOWN).multiplyScalar(Math.cos(angle)).addScaledVector(fwd, Math.sin(angle));
      // (elbows a touch in front of the body, so the dumbbells hang just in front of the thighs)
      W.copy(S).addScaledVector(DOWN, ARM.upper).addScaledVector(fwd, 0.08).addScaledVector(out, 0.02).addScaledVector(a, ARM.fore);
      F.copy(a);
      if (exercise === "curl") P.copy(fwd).multiplyScalar(Math.cos(angle)).addScaledVector(UP, Math.sin(angle));
      else P.copy(out).negate();
      break;
    }
    case "press": {
      // Dumbbells by the shoulders, pressed up until the arms are nearly straight.
      const e = easeInOut(k);
      W.copy(S).addScaledVector(out, 0.17).addScaledVector(fwd, 0.04).addScaledVector(UP, 0.03);
      Wr.copy(S).addScaledVector(out, 0.07).addScaledVector(fwd, 0.03).addScaledVector(UP, 0.38); // wrist; the handle ends ~0.46 m up
      W.lerp(Wr, e);
      F.copy(UP);
      P.copy(fwd);
      break;
    }
    case "lateral": {
      // Arms (soft elbows) raised out to the sides, up to shoulder height.
      const angle = 0.15 + k * 1.35;
      a.copy(DOWN).multiplyScalar(Math.cos(angle)).addScaledVector(out, Math.sin(angle));
      W.copy(S).addScaledVector(a, ARM.upper + ARM.fore - 0.04).addScaledVector(fwd, 0.07);
      F.copy(a);
      P.copy(out).multiplyScalar(-Math.cos(angle)).addScaledVector(DOWN, Math.sin(angle));
      break;
    }
  }
  W.addScaledVector(F.normalize(), HAND_REACH);
}

/**
 * The dumbbell game in the scene: while you're at the rack (standing) or on the bench
 * (seated) and have started a set, it runs each rep — pick them up, grind (Space fills
 * the ring, see DumbbellHud), lift, squeeze, lower — moves the two dumbbells and tells
 * the avatar where its hands go (dumbbellLive.lift).
 */
export function DumbbellGame() {
  const focusedId = useRoomStore((s) => s.focusedId);
  const entering = useRoomStore((s) => s.entering);
  const phase = useDumbbellStore((s) => s.phase);
  const kg = useDumbbellStore((s) => s.kg);
  const here = focusedId === DUMBBELLS.rackId || focusedId === DUMBBELLS.benchId;
  const playing = here && entering === null && phase !== "pick";
  const station = useMemo(() => stationOf(focusedId), [focusedId]);
  const bells = useRef<(THREE.Group | null)[]>([]);
  const timer = useRef(0);
  const reducedMotion = useReducedMotion();

  // Walking away ends the set.
  useEffect(() => {
    if (!here) useDumbbellStore.getState().stop();
  }, [here]);

  useEffect(() => {
    dumbbellLiftRef.current = playing ? dumbbellLive.lift : null;
    dumbbellLive.power = 0;
    timer.current = 0;
    return () => {
      dumbbellLiftRef.current = null;
    };
  }, [playing]);

  useFrame((_, rawDelta) => {
    if (!playing || !station) return;
    const dt = Math.min(rawDelta, 0.1);
    const game = useDumbbellStore.getState();
    const r = game.reps;
    timer.current += dt;
    const t = timer.current;
    const next = (p: typeof game.phase) => {
      game.setPhase(p);
      timer.current = 0;
    };

    let k = 0; // 0 = bottom of the rep, 1 = top
    let ready = 1; // 0 = arms by the sides (picking them up), 1 = in position
    let strain = 0;
    switch (game.phase) {
      case "setup":
        ready = easeInOut(Math.min(1, t / DUMBBELLS.setupTime));
        if (t > DUMBBELLS.setupTime) next("grind");
        break;
      case "grind":
        if (dumbbellLive.power >= 1) {
          dumbbellLive.power = 1;
          next("lift");
        } else dumbbellLive.power = Math.max(0, dumbbellLive.power - drainRate(r, game.kg, game.exercise) * liftFactors().drain * dt);
        strain = dumbbellLive.power;
        k = strain * 0.1; // they start to move as you push
        break;
      case "lift": {
        const p = Math.min(1, t / (DUMBBELLS.liftTime + DUMBBELLS.liftTimePerRep * r));
        k = easeInOut(p);
        strain = 1;
        if (p >= 1) next("top");
        break;
      }
      case "top":
        k = 1;
        if (t > DUMBBELLS.topTime) next("lower");
        break;
      case "lower": {
        const p = Math.min(1, t / DUMBBELLS.lowerTime);
        k = 1 - easeInOut(p);
        if (p >= 1) {
          game.finishRep();
          dumbbellLive.power = 0;
          next("grind");
        }
        break;
      }
      default:
        return;
    }
    const shake = reducedMotion ? 0 : strain * Math.min(1, 0.3 + r * 0.08) * 0.005 * Math.sin(t * 50);

    const lift = dumbbellLive.lift;
    fwd.set(Math.sin(station.facing), 0, Math.cos(station.facing));
    leftV.set(Math.cos(station.facing), 0, -Math.sin(station.facing));
    const seated = station.posture === "seated";
    for (const [i, side] of (["left", "right"] as const).entries()) {
      const sign = side === "left" ? 1 : -1;
      out.copy(leftV).multiplyScalar(sign);
      // The avatar reports its shoulders once it's posed; until then, estimate them.
      const measured = lift.shoulders[side];
      if (measured[1] > 0.5) S.set(...measured);
      else S.set(...station.position).addScaledVector(UP, seated ? 1.02 : 1.36).addScaledVector(out, 0.17);

      armPose(game.exercise, k);
      W.y += shake;
      if (ready < 1) {
        // From hanging by the sides (just picked up) into the start position.
        Wr.copy(S).addScaledVector(DOWN, ARM.upper + ARM.fore - 0.05 + HAND_REACH).addScaledVector(out, 0.06).addScaledVector(fwd, 0.1);
        W.lerpVectors(Wr, W, ready);
        F.lerp(DOWN, 1 - ready).normalize();
        P.lerp(a.copy(out).negate(), 1 - ready).normalize();
      }
      lift.hands[side][0] = W.x;
      lift.hands[side][1] = W.y;
      lift.hands[side][2] = W.z;
      lift.grip[side].fingers = [F.x, F.y, F.z];
      lift.grip[side].palm = [P.x, P.y, P.z];

      // The hand target is the handle itself (the avatar closes its fist round that point),
      // so the dumbbell goes exactly there, its handle across the palm.
      const bell = bells.current[i];
      if (bell) {
        F.normalize();
        P.addScaledVector(F, -P.dot(F)).normalize();
        bell.position.copy(W);
        X.crossVectors(F, P).normalize();
        Z.crossVectors(X, P);
        bell.quaternion.setFromRotationMatrix(basis.makeBasis(X, P, Z));
      }
    }
  });

  if (!playing) return null;
  return (
    <>
      {[0, 1].map((i) => (
        <group
          key={i}
          ref={(el) => {
            bells.current[i] = el;
          }}
        >
          <Dumbbell kg={kg} position={[0, 0, 0]} centered />
        </group>
      ))}
    </>
  );
}
