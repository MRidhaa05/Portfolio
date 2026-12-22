"use client";

import { FLAT_SCREEN, FlatScreen } from "../../../lib/FlatScreen";

/** 65″ TV (16:9 picture, metres). Origin = centre of the picture, facing +Z; back against the wall. */
export const MUSIC_TV = { width: 1.43, height: 0.805, depth: FLAT_SCREEN.glass } as const;

/** Slim wall-mounted flat-screen TV. Its picture is drawn by whoever places it (e.g. the music module). */
export function WallTv() {
  return <FlatScreen width={MUSIC_TV.width} height={MUSIC_TV.height} />;
}
