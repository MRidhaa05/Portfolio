"use client";

import { lazy } from "react";
import type { Look } from "../config/clothes";
import { AvatarSlot } from "./AvatarSlot";

const VrmFigure = lazy(() => import("./VrmFigure").then((m) => ({ default: m.VrmFigure })));

/**
 * A copy of your avatar for another canvas (e.g. the system menu): stands at ease,
 * feet at the origin, facing +Z, and can wear something different from the one in the room.
 */
export function AvatarFigure({ look }: { look: Look }) {
  return (
    <AvatarSlot>
      <VrmFigure look={look} />
    </AvatarSlot>
  );
}
