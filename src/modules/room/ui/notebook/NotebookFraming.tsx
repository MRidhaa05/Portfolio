"use client";

import { useThree } from "@react-three/fiber";
import type { CameraControls } from "@react-three/drei";
import { useEffect } from "react";
import { roomLayout } from "../../config/layout";
import { NOTEBOOK_DESK, NOTEBOOK_VIEW } from "../../config/notebook";
import { resolveItemViewpoint } from "../../lib/viewpoint";
import { useNotebookStore } from "../../model/notebook.store";
import { useRoomStore } from "../../model/room.store";

const desk = roomLayout.find((i) => i.id === NOTEBOOK_DESK);

/** Watching from outside: the camera comes in over his shoulder while he reads, and goes back after. */
export function NotebookFraming() {
  const getThree = useThree((s) => s.get);
  const watching = useRoomStore((s) => s.focusedId === NOTEBOOK_DESK && s.focusView === "thirdPerson" && s.entering === null);
  const reading = useNotebookStore((s) => s.phase === "coming" || s.phase === "reading");

  useEffect(() => {
    if (!watching || !reading || !desk) return;
    const fly = (viewpoint = desk.viewpoint) => {
      const controls = getThree().controls as unknown as CameraControls | null;
      if (!controls?.setLookAt) return;
      const { camera, target } = resolveItemViewpoint({ ...desk, viewpoint });
      controls.smoothTime = 0.5;
      void controls.setLookAt(...camera, ...target, true);
    };
    // (After the camera rig has reacted to the same click.)
    const frame = requestAnimationFrame(() => fly(NOTEBOOK_VIEW));
    return () => {
      cancelAnimationFrame(frame);
      const { focusedId, entering } = useRoomStore.getState();
      if (focusedId === NOTEBOOK_DESK && !entering) fly();
    };
  }, [watching, reading, getThree]);
  return null;
}
