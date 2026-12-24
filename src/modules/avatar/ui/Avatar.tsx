"use client";

import { lazy, type RefObject } from "react";
import type { Vector3 } from "three";
import type { AvatarHands, AvatarMotion, AvatarPosture, AvatarReach, AvatarView, AvatarLift } from "../model/types";
import { AvatarSlot } from "./AvatarSlot";

// Loaded on demand, so the 3D model doesn't hold up the first paint.
const VrmAvatar = lazy(() => import("./VrmAvatar").then((m) => ({ default: m.VrmAvatar })));

export interface AvatarProps {
  view?: AvatarView;
  motion?: RefObject<AvatarMotion | null>;
  /** Something for the right hand to pick up and put down (e.g. a chess piece). */
  reach?: AvatarReach | null;
  /** Standing (default) or sitting on a chair. */
  posture?: AvatarPosture;
  /** Where to rest the hands (world space), e.g. on a keyboard and mouse. */
  hands?: AvatarHands | null;
  /** Shoes off for now, whatever the outfit (in bed). */
  barefoot?: boolean;
  /** Height of what the feet rest on while seated (world metres), e.g. a rug. */
  floor?: number;
  /** World point to look at, read every frame. */
  gaze?: RefObject<Vector3 | null>;
  /** A deadlift in progress (read every frame; see AvatarLift). */
  lift?: RefObject<AvatarLift | null>;
}

/** Your character (public/models/avatar.vrm). Origin between the feet, facing +Z. */
export function Avatar(props: AvatarProps) {
  return (
    <AvatarSlot>
      <VrmAvatar {...props} />
    </AvatarSlot>
  );
}
