import type { AvatarHandAim, AvatarHands } from "@/modules/avatar";
import type { PlayerSpawn } from "@/modules/player";
import type { Vec3 } from "@/shared/three";
import { DEADLIFT } from "../config/deadlift";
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
  /** Height of what the feet rest on while seated. */
  floor: number;
  exitDistance: number;
  /** Where you stand after leaving, when that isn't a step back from `position`. */
  exit: Vec3 | null;
  /** World points for the wrists, if the station has them. */
  hands: AvatarHands | null;
}

/**
 * Stations always watched from outside, even when you walked up to them in first person:
 * the deadlift's hip hinge swings the head down through where the camera would be.
 * At the wardrobe you'd otherwise not see what you're wearing, and at the chess board
 * you sit opposite your character (see ChessSeat.tsx).
 */
const THIRD_PERSON_ONLY = new Set<string>([DEADLIFT.itemId, "wardrobe", "chess"]);

/** Whether a station is seen through your avatar's eyes in this view. */
export const usesEyeView = (id: string | null, view: string) => view === "firstPerson" && !!id && !THIRD_PERSON_ONLY.has(id);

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
  const turn = ([lx, ly, lz]: Vec3): Vec3 => [lx * cos + lz * sin, ly, -lx * sin + lz * cos];
  const aim = ({ fingers, palm }: AvatarHandAim): AvatarHandAim => ({ fingers: turn(fingers), palm: turn(palm) });
  const [x, , z] = toWorld(item.station.position);
  return {
    position: [x, item.station.elevation ?? 0, z],
    facing: yaw + item.station.facing,
    focus: toWorld(item.station.lookAt ?? [0, 0, 0]),
    posture: item.station.posture ?? "standing",
    floor: item.station.floor ?? 0,
    exitDistance: item.station.exitDistance ?? 0.3,
    exit: item.station.exit ? toWorld(item.station.exit) : null,
    hands: item.station.hands
      ? {
          left: item.station.hands.left && toWorld([...item.station.hands.left]),
          right: item.station.hands.right && toWorld([...item.station.hands.right]),
          ...(item.station.hands.aims ? { aims: { left: aim(item.station.hands.aims.left), right: aim(item.station.hands.aims.right) } } : {}),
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

/** Where first person resumes after leaving a station: a small step back (or its own exit), still facing it. */
export function stationSpawn(station: StationPlacement): PlayerSpawn {
  const back = station.exitDistance;
  const [x, , z] = station.position;
  return {
    position: station.exit ? [station.exit[0], 0, station.exit[2]] : [x - Math.sin(station.facing) * back, 0, z - Math.cos(station.facing) * back],
    lookAt: [station.focus[0], station.focus[1], station.focus[2]],
  };
}
