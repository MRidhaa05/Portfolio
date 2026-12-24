"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { AVATAR } from "../config/avatar";
import type { Look } from "../config/clothes";
import { dressAvatar } from "../lib/customize";
import { createFigure } from "../lib/figure";
import { createAnimator } from "../lib/pose";
import { useVrm } from "../lib/useVrm";

/** Your avatar standing at ease in another scene, wearing `look` (see createFigure). */
export function VrmFigure({ look }: { look: Look }) {
  const vrm = useVrm();
  const getThree = useThree((s) => s.get);
  const [figure] = useState(() => createFigure(vrm));
  const [animator] = useState(() => createAnimator(figure.vrm, AVATAR.pitchFollow));

  // Show the full model, not the head-less first-person copy.
  useEffect(() => {
    const fp = vrm.firstPerson;
    if (!fp) return;
    const { camera } = getThree();
    camera.layers.enable(fp.thirdPersonOnlyLayer);
    camera.layers.disable(fp.firstPersonOnlyLayer);
  }, [vrm, getThree]);

  useEffect(() => {
    dressAvatar(figure.vrm, look);
  }, [figure, look]);

  useEffect(() => () => figure.dispose(), [figure]);

  useFrame(({ clock }, delta) => {
    animator.update({ view: "thirdPerson", posture: "standing", hands: null, motion: null, reach: null, time: clock.elapsedTime, dt: Math.min(delta, 0.05) });
    figure.update();
  });

  return <primitive object={figure.vrm.scene} />;
}
