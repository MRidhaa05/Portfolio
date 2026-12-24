import type { Vector3 } from "three";
import type { Vec3 } from "@/shared/three";

/** The controller's live physics state, shared with the avatar every frame. */
export interface PlayerBody {
  position: { x: number; y: number; z: number };
  velocity: Vector3;
  grounded: boolean;
  bobPhase: number;
  bobAmount: number;
  /** 0 = standing, 1 = crouched (eased). */
  crouch: number;
}

/** An axis-aligned solid box the player can't walk through (but can jump onto). */
export interface Collider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  bottom: number;
  top: number;
}

/** The walkable floor rectangle. */
export interface Bounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Something the player can press E on. */
export interface Interactable {
  id: string;
  label: string;
  /** True if E does something (focus it); false = just show its name and credit. */
  usable: boolean;
  /** What E does, e.g. "Play a game of chess". */
  action?: string;
  /** Small print: who made the 3D model. */
  credit?: string | null;
  /** World position the player has to look towards. */
  position: Vec3;
  /** How close you must be (metres, along the floor); default `PLAYER.interactDistance`. */
  range?: number;
}

export interface PlayerSpawn {
  /** Feet position. */
  position: Vec3;
  /** Point the player initially looks at. */
  lookAt: Vec3;
}
