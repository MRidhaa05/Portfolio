"use client";

import { useEffect } from "react";
import { useDisposable } from "@/shared/three";
import { MUSIC } from "../config/music";
import { createTvPicture } from "../lib/paintTv";
import { themeOf, useMusicStore } from "../model/music.store";

/**
 * What the TV shows while you're not using it. It's part of the 3D scene, so it stays
 * locked to the TV as you move, and anything in front of the TV covers it.
 */
export function TvPicture({ width, height }: { width: number; height: number }) {
  const picture = useDisposable(createTvPicture);

  useEffect(() => {
    const paint = () => {
      const state = useMusicStore.getState();
      const channel = MUSIC.find((c) => c.id === state.channelId) ?? MUSIC[0];
      picture.paint({ ...state, channels: MUSIC, channel, theme: themeOf(state) });
    };
    paint();
    void document.fonts?.ready.then(paint);
    return useMusicStore.subscribe(paint);
  }, [picture]);

  return (
    <mesh raycast={() => null}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={picture.texture} toneMapped={false} />
    </mesh>
  );
}
