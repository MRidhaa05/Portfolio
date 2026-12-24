import type { AvatarHands } from "@/modules/avatar";
import type { AssetId, AssetOptions, Viewpoint } from "@/modules/assets";
import type { Vec3 } from "@/shared/three";

/** One object placed in the room. The whole room is just a list of these. */
export interface PlacedItem {
  /** Unique within the room (two lamps = two ids, same `asset`). */
  id: string;
  /** Which catalogue asset to render. */
  asset: AssetId;
  position: Vec3;
  /** Euler rotation in radians. Use `rotation: [0, Math.PI / 2, 0]` to turn 90°. */
  rotation?: Vec3;
  scale?: number;
  /** Label shown on hover. Defaults to the asset name. */
  label?: string;
  /** Settings passed to the asset, e.g. `{ src: "/posters/poster-1.jpg" }` for a frame. */
  options?: AssetOptions;
  /** Override the asset's own close-up camera (in the item's local space). */
  viewpoint?: Viewpoint;
  /**
   * Where your avatar stands while this item is focused (item's local space):
   * x/z on the floor (y is ignored) and the direction it faces (radians, 0 = +Z).
   */
  station?: ItemStation;
}

/** Where and how your avatar uses an item (all in the item's local space). */
export interface ItemStation {
  /** Floor point to stand on, or the seat centre to sit on (y is ignored). */
  position: Vec3;
  /** Direction the avatar faces (radians, 0 = +Z). */
  facing: number;
  /** Standing (default) or sitting on a chair. */
  posture?: "standing" | "seated";
  /** What the first-person view looks at (default: the item's origin). */
  lookAt?: Vec3;
  /** How far back you step when you leave it (metres, default 0.3). */
  exitDistance?: number;
  /** How high the floor is where you stand (metres), e.g. on a lifting platform. */
  elevation?: number;
  /** Height of what your feet rest on while seated there (metres), e.g. a rug. */
  floor?: number;
  /** Where the wrists rest while using it (e.g. keyboard and mouse). */
  hands?: AvatarHands;
  /** Where you end up when you leave, if not behind the station: floor point (you face the item). */
  exit?: Vec3;
}
