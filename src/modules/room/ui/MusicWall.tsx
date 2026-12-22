"use client";

import { MUSIC_TV } from "@/modules/assets";
import { MusicAmbience, MusicTvScreen } from "@/modules/music";
import * as THREE from "three";
import { roomLayout } from "../config/layout";
import { ROOM } from "../config/room";
import { useRoomStore } from "../model/room.store";

const TV_ID = "music-tv";
const tv = roomLayout.find((item) => item.id === TV_ID);
const screenCentre = new THREE.Vector3(...(tv?.position ?? [0, 0, 0]));
const half = ROOM.width / 2;

/**
 * Is a wall between the camera and the TV? The TV hangs on the right wall, so from
 * behind that wall it's hidden; from outside the left or back wall, only if the line
 * of sight passes through that wall (the room is open at the top and front).
 */
function behindAWall(camera: THREE.Camera) {
  const c = camera.position;
  if (c.x > half - 0.02) return true; // outside the right wall: looking at the TV's back
  const crosses = (t: number) => {
    if (t <= 0 || t >= 1) return false;
    const y = c.y + (screenCentre.y - c.y) * t;
    return y > 0 && y < ROOM.height;
  };
  if (c.x < -half && crosses((-half - c.x) / (screenCentre.x - c.x))) return true;
  if (c.z < -half && crosses((-half - c.z) / (screenCentre.z - c.z))) return true;
  return false;
}

/** Puts the music player on the music TV's screen and the coloured glow around it. */
export function MusicWall() {
  const focused = useRoomStore((s) => s.focusedId === TV_ID);
  if (!tv) return null;
  return (
    <group position={tv.position} rotation={tv.rotation}>
      <group position-z={MUSIC_TV.depth + 0.001}>
        <MusicTvScreen width={MUSIC_TV.width} height={MUSIC_TV.height} interactive={focused} isHidden={behindAWall} />
      </group>
      <group position={[0, 0.2, 0.35]}>
        <MusicAmbience />
      </group>
    </group>
  );
}
