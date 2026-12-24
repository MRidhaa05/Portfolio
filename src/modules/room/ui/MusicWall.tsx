"use client";

import { MUSIC_TV } from "@/modules/assets";
import { MusicAmbience, MusicTvScreen } from "@/modules/music";
import { roomLayout } from "../config/layout";
import { useRoomStore } from "../model/room.store";

const TV_ID = "music-tv";
const tv = roomLayout.find((item) => item.id === TV_ID);

/** Puts the music player on the music TV's screen and the coloured glow around it. */
export function MusicWall() {
  const focused = useRoomStore((s) => s.focusedId === TV_ID);
  if (!tv) return null;
  return (
    <group position={tv.position} rotation={tv.rotation}>
      <group position-z={MUSIC_TV.depth + 0.001}>
        <MusicTvScreen width={MUSIC_TV.width} height={MUSIC_TV.height} interactive={focused} />
      </group>
      <group position={[0, 0.2, 0.35]}>
        <MusicAmbience />
      </group>
    </group>
  );
}
