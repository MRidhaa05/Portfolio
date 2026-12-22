"use client";

import { lazy, type RefObject } from "react";
import type { AvatarHands, AvatarMotion, AvatarPosture, AvatarReach, AvatarView, AvatarLift } from "../model/types";
import { AvatarSlot } from "./AvatarSlot";

// Loaded on demand, so the 3D model doesn't hold up the first paint.
const VrmAvatar = lazy(() => import("./VrmAvatar").then((m) => ({ default: m.VrmAvatar })));

export interface AvatarProps {
  view?: AvatarView;
  motion?: RefObject<AvatarMotion | null>;
  /** Right-hand reach gesture (e.g. moving a chess piece). */
  reach?: AvatarReach | null;
  /** Standing (default) or sitting on a chair. */
  posture?: AvatarPosture;
  /** Where to rest the hands (world space), e.g. on a keyboard and mouse. */
  hands?: AvatarHands | null;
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
