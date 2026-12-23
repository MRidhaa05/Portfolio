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

/**
 * One thing for the avatar's hand to pick up, carry and put down. Points are world space
 * and mean the spot the fingertips close on. (Same shape as the avatar module's HandStep.)
 */
export interface HandStep {
  from: (out: THREE.Vector3) => THREE.Vector3;
  to: (out: THREE.Vector3) => THREE.Vector3;
  /** Lowest height the grip may cross at while carrying, and the empty fingertips may come and go at. */
  over: number;
  above: number;
  /** Half its thickness at the grip, and at its widest above that, along a horizontal direction. */
  half: (x: number, z: number) => number;
  widest: (x: number, z: number) => number;
  /** For something flat: the horizontal direction it is thin in. */
  thin?: readonly [number, number];
  /** Room between a point and the nearest other thing standing there (metres; below 0 = inside it). */
  room?: (x: number, y: number, z: number) => number;
  /** Called every frame while it's held. */
  hold: (at: THREE.Vector3) => void;
  taken?: () => void;
  placed?: () => void;
}

/** Something an asset asks the scene to do. */
export type AssetAction =
  | {
      /** Have your avatar pick things up and put them down, one after the other. */
      type: "move";
      steps: HandStep[];
      begun: () => void;
      done: () => void;
    }
  | {
      /** Stop that and bring the hand home. */
      type: "letGo";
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
