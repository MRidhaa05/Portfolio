"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Object3D, type DirectionalLight } from "three";
import { AVATAR, AVATAR_EYES } from "../config/avatar";
import { createAnimator } from "../lib/pose";
import { OUTFITS } from "../config/outfits";
import { dressAvatar } from "../lib/customize";
import { useVrm } from "../lib/useVrm";
import { useOutfitStore } from "../model/outfit.store";
import type { AvatarHands, AvatarMotion, AvatarPosture, AvatarReach, AvatarView, AvatarLift } from "../model/types";

export interface VrmAvatarProps {
  view?: AvatarView;
  motion?: RefObject<AvatarMotion | null>;
  reach?: AvatarReach | null;
  /** Standing (default) or sitting on a chair. */
  posture?: AvatarPosture;
  /** Where to rest the hands (world space), e.g. on a keyboard and mouse. */
  hands?: AvatarHands | null;
  /** A deadlift in progress (read every frame). */
  lift?: RefObject<AvatarLift | null>;
  /** Defaults to `AVATAR.vrmUrl`. */
  url?: string;
}

/**
 * Renders the VRM avatar with procedural animation, blinking and hair/cloth
 * physics (spring bones). In first person the head is hidden from the camera.
 * Origin = between the feet, facing +Z.
 */
export function VrmAvatar({ view = "thirdPerson", posture = "standing", hands = null, motion, reach = null, lift, url }: VrmAvatarProps) {
  const vrm = useVrm(url);
  const getThree = useThree((s) => s.get);
  const blink = useRef({ next: 2, t: -1 });
  const [animator] = useState(() => createAnimator(vrm, AVATAR.pitchFollow));
  // Spring bones (hair, coat) are re-settled for a couple of frames after a jump
  // in position, e.g. switching between the overview and first person.
  const settleFrames = useRef(3);

  useEffect(() => {
    settleFrames.current = 3;
  }, [view]);

  // First person: the camera sees a head-less copy; third person: the full model.
  // Shadows always use the full model, so your silhouette (hair and all) shows on the floor.
  useEffect(() => {
    const fp = vrm.firstPerson;
    if (!fp) return;
    const { camera, scene } = getThree();
    if (view === "firstPerson") {
      camera.layers.enable(fp.firstPersonOnlyLayer);
      camera.layers.disable(fp.thirdPersonOnlyLayer);
    } else {
      camera.layers.enable(fp.thirdPersonOnlyLayer);
      camera.layers.disable(fp.firstPersonOnlyLayer);
    }
    scene.traverse((object) => {
      const light = object as DirectionalLight;
      if (light.isLight && light.castShadow && light.shadow) light.shadow.camera.layers.enable(fp.thirdPersonOnlyLayer);
    });
  }, [vrm, getThree, view]);

  // Wardrobe: dye the clothes whenever the outfit changes.
  const outfitId = useOutfitStore((s) => s.outfitId);
  useEffect(() => {
    const outfit = OUTFITS.find((o) => o.id === outfitId) ?? OUTFITS[0];
    dressAvatar(vrm, { top: outfit.top, bottom: outfit.bottom, shoes: outfit.shoes });
  }, [vrm, outfitId]);

  // A marker between the eyes (child of the head bone) so a first-person camera can ride along.
  useEffect(() => {
    const head = vrm.humanoid.getRawBoneNode("head");
    if (!head) return;
    const eyes = new Object3D();
    eyes.name = AVATAR_EYES;
    const offset = vrm.lookAt?.offsetFromHeadBone;
    // The head bone's space is scaled with the model; offsets are in model units.
    eyes.position.set(offset?.x ?? 0, offset?.y ?? 0.06, offset?.z ?? 0);
    head.add(eyes);
    return () => {
      head.remove(eyes);
    };
  }, [vrm]);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    const lifting = lift?.current ?? null;
    animator.update({ view, posture, hands: lifting?.hands ?? hands, lift: lifting?.depth ?? null, liftGrip: lifting?.grip ?? null, shoulders: lifting?.shoulders ?? null, motion: motion?.current ?? null, reach, time, dt: Math.min(delta, 0.1) });

    // Blink every few seconds.
    const b = blink.current;
    if (time > b.next) {
      b.t = 0;
      const [min, max] = AVATAR.blinkEvery;
      b.next = time + min + Math.random() * (max - min);
    }
    if (b.t >= 0) {
      b.t += delta;
      const weight = Math.max(0, 1 - Math.abs(b.t - 0.08) / 0.08);
      vrm.expressionManager?.setValue("blink", weight);
      if (b.t > 0.16) b.t = -1;
    }

    if (settleFrames.current > 0) {
      settleFrames.current -= 1;
      vrm.springBoneManager?.reset();
    }
    vrm.update(Math.min(delta, 0.05));
  });

  return <primitive object={vrm.scene} />;
}
