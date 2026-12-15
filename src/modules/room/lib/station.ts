import type { PlayerSpawn } from "@/modules/player";
import type { Vec3 } from "@/shared/three";
import { roomLayout } from "../config/layout";

/** Where your avatar stands to use an item, in world space. */
export interface StationPlacement {
  /** Point on the floor. */
  position: Vec3;
  /** Direction the avatar faces (radians, 0 = +Z). */
  facing: number;
  /** Point the station is used on, e.g. the centre of the chess board or the monitor. */
  focus: Vec3;
  posture: "standing" | "seated";
  exitDistance: number;
  /** World points for the wrists, if the station has them. */
  hands: { left?: Vec3; right?: Vec3 } | null;
}

/** World placement of an item's `station`, or null if the item has none. */
export function stationOf(id: string | null): StationPlacement | null {
  const item = roomLayout.find((i) => i.id === id);
  if (!item?.station) return null;
  const yaw = item.rotation?.[1] ?? 0;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const toWorld = ([lx, ly, lz]: Vec3): Vec3 => [
    item.position[0] + lx * cos + lz * sin,
    item.position[1] + ly,
    item.position[2] - lx * sin + lz * cos,
  ];
  const [x, , z] = toWorld(item.station.position);
  return {
    position: [x, item.station.elevation ?? 0, z],
    facing: yaw + item.station.facing,
    focus: toWorld(item.station.lookAt ?? [0, 0, 0]),
    posture: item.station.posture ?? "standing",
    exitDistance: item.station.exitDistance ?? 0.3,
    hands: item.station.hands
      ? {
          left: item.station.hands.left && toWorld(item.station.hands.left),
          right: item.station.hands.right && toWorld(item.station.hands.right),
        }
      : null,
  };
}

/** Camera at your avatar's eyes at a station, looking at what it's using. */
export function stationEyeView(station: StationPlacement, eyeHeight: number) {
  const [x, , z] = station.position;
  const forward = 0.08; // eyes sit slightly in front of the body's centre
  return {
    camera: [x + Math.sin(station.facing) * forward, eyeHeight, z + Math.cos(station.facing) * forward] as Vec3,
    target: [station.focus[0], station.focus[1] + 0.02, station.focus[2]] as Vec3,
  };
}

/** Where first person resumes after leaving a station: a small step back, still facing it. */
export function stationSpawn(station: StationPlacement): PlayerSpawn {
  const back = station.exitDistance;
  const [x, , z] = station.position;
  return {
    position: [x - Math.sin(station.facing) * back, 0, z - Math.cos(station.facing) * back],
    lookAt: [station.focus[0], station.focus[1], station.focus[2]],
  };
}
