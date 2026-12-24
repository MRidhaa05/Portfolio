"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { Avatar } from "@/modules/avatar";
import { isTap, useHoverCursor } from "@/shared/three";
import { PLAYER_SPAWN } from "../config/room";
import { DEADLIFT } from "../config/deadlift";
import { stationOf, usesEyeView } from "../lib/station";
import { deadliftLiftRef } from "../model/deadlift.store";
import { DUMBBELLS } from "../config/dumbbells";
import { dumbbellLiftRef } from "../model/dumbbell.store";
import { SLEEPING } from "../lib/wake";
import { useRoomStore } from "../model/room.store";
import { useChessGaze } from "./chess/useChessGaze";
import { NOTEBOOK_DESK } from "../config/notebook";
import { isHoldingNotebook, useNotebookStore } from "../model/notebook.store";
import { notebookGaze, notebookHands } from "../model/notebookPose";
import { useWardrobeStore } from "../model/wardrobe.store";

const UP = new THREE.Vector3(0, 1, 0);

const spawn = {
  position: PLAYER_SPAWN.position,
  facing: Math.atan2(PLAYER_SPAWN.lookAt[0] - PLAYER_SPAWN.position[0], PLAYER_SPAWN.lookAt[2] - PLAYER_SPAWN.position[2]),
};

/**
 * Your avatar in the overview: standing at the spawn point (click it to step in),
 * or at an item's station while that item is focused — e.g. across the chess board from you (or seen
 * through its eyes, head hidden, for a first-person focus).
 */
export function AvatarStandIn() {
  const focusedId = useRoomStore((s) => s.focusedId);
  const reach = useRoomStore((s) => s.avatarReach);
  const focusView = useRoomStore((s) => s.focusView);
  const enterFirstPerson = useRoomStore((s) => s.enterFirstPerson);
  const asleep = useRoomStore((s) => !s.awake);
  const { hovered, handlers } = useHoverCursor(focusedId === null);
  const station = stationOf(focusedId);
  const { position, facing } = station ?? spawn;
  const sleeping = asleep && !station;
  const gaze = useChessGaze(focusedId === "chess");
  const hasNotebook = useNotebookStore(isHoldingNotebook) && focusedId === NOTEBOOK_DESK;
  const upright = useMemo(() => new THREE.Quaternion().setFromAxisAngle(UP, facing), [facing]);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (focusedId !== null || !isTap(event)) return;
    event.stopPropagation();
    enterFirstPerson();
  };

  return (
    <group
      position={sleeping ? SLEEPING.position : position}
      // Always one quaternion prop: swapping between `quaternion` and `rotation` props makes
      // react-three-fiber reset the dropped one, which left you lying in the floor or upright in bed.
      quaternion={sleeping ? SLEEPING.quaternion : upright}
      onClick={handleClick}
      {...handlers}
    >
      <Turning>
      <Avatar view={station && usesEyeView(focusedId, focusView) ? "firstPerson" : "thirdPerson"} reach={station ? reach : null}
        barefoot={sleeping}
        floor={station?.floor}
        posture={station?.posture ?? "standing"}
        hands={hasNotebook ? notebookHands : (station?.hands ?? null)}
        gaze={focusedId === "chess" ? gaze : hasNotebook ? notebookGaze : undefined}
        lift={
          focusedId === DEADLIFT.itemId
            ? deadliftLiftRef
            : focusedId === DUMBBELLS.rackId || focusedId === DUMBBELLS.benchId
              ? dumbbellLiftRef
              : undefined
        }
      />
      </Turning>
      {hovered && (
        <Html position={sleeping ? [0, 1.5, 0.5] : [0, 1.95, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <span className="rounded-full bg-neutral-900/85 px-3 py-1 text-xs font-medium whitespace-nowrap text-white shadow-lg">
            {sleeping ? "That's me, asleep — click to wake up" : "That's me — click to walk around"}
          </span>
        </Html>
      )}
    </group>
  );
}

/** Turns you round to show your back (the wardrobe's Turn around button). */
function Turning({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const { rotation } = group.current;
    rotation.y = THREE.MathUtils.damp(rotation.y, useWardrobeStore.getState().turned ? Math.PI : 0, 6, Math.min(delta, 0.05));
  });
  return <group ref={group}>{children}</group>;
}
