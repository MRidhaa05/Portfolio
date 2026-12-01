import type { ComponentType } from "react";
import type * as THREE from "three";
import type { Vec3 } from "@/shared/three";

/** Props every asset component receives from the scene that places it. */
export interface AssetProps {
  /**
   * True when the visitor has focused this object (camera zoomed in).
   * Assets only enable their own inner interactions (moving chess pieces,
   * pressing keys…) while active; otherwise clicks bubble up to the scene.
   */
  active?: boolean;
  /**
   * Lets the scene animate a character alongside the asset, e.g. the avatar's
   * hand picking up a chess piece. Only passed while the asset is active.
   */
  onAction?: (action: AssetAction) => void;
  /** Per-placement settings from the room layout (e.g. which image a poster frame shows). */
  options?: AssetOptions;
}

export type AssetOptions = Record<string, string | number | boolean>;

/** Something an asset asks the scene to do. Times are in seconds. */
export type AssetAction =
  | {
      /** Have your avatar take hold of `object` and follow it while it moves. */
      type: "grab";
      object: THREE.Object3D;
      /** Where to take hold of it: metres above the object's origin. */
      gripHeight: number;
      /** `performance.now() / 1000` when the gesture starts. */
      start: number;
      /** The object waits this long for the hand before it moves. */
      reachTime: number;
      carryTime: number;
      releaseTime: number;
    }
  | {
      /** Fly the camera into `object` (a screen, facing its local +Z) and open `href`. */
      type: "open";
      href: string;
      object: THREE.Object3D;
    };

export type AssetCategory = "furniture" | "games" | "music" | "sports" | "art" | "tech" | "decor";

/** A camera position and look-at target, in the asset's own local space. */
export interface Viewpoint {
  camera: Vec3;
  target: Vec3;
}

export interface AssetDefinition {
  name: string;
  category: AssetCategory;
  description: string;
  /** Approximate footprint `[width, height, depth]` in metres. Origin is bottom-centre. */
  size: Vec3;
  /** Where the camera goes when this asset is focused (also used by the asset lab). */
  viewpoint: Viewpoint;
  /** Short instruction shown to visitors while the asset is focused. */
  hint?: string;
  /** What you can do with it, shown in its popup (e.g. "Sit down and open my portfolio"). */
  action?: string;
  /** Which downloaded model's credit to show in its popup (id in src/shared/config/credits.ts). */
  credit?: string;
  /** Assets that are pure decoration can opt out of being focusable. */
  focusable?: boolean;
  /**
   * Whether the first-person player collides with (and can stand on) this asset's
   * bounding box. Default true. Turn off for small things that sit on other furniture.
   */
  solid?: boolean;
  Component: ComponentType<AssetProps>;
}
