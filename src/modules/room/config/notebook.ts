import { DESK, NOTEBOOK } from "@/modules/assets";
import type { Viewpoint } from "@/modules/assets";
import type { Vec3 } from "@/shared/three";

/** The desk's id in the room layout. */
export const NOTEBOOK_DESK = "desk";

/** Where the notebook lies and where he reads it: desk space, metres, +z towards the chair. */
export const NOTEBOOK_PLACE = {
  /** Middle of the closed notebook on the desk top, and how far it's turned. */
  desk: { position: [-0.7, DESK.height + NOTEBOOK.cover, 0.16] as Vec3, turn: 0.18 },
  /** Middle of the spine in front of his chest, leaning back by `lean` (0 = upright) and
   *  turned a little to his right by `turn`, so you can read along from outside. */
  read: { position: [0, 1.0, 0.35] as Vec3, lean: 0.75, turn: 0.3 },
  /** How high it lifts off before it comes over. */
  lift: 0.3,
} as const;

/** Over his shoulder while he reads (desk space), when you're watching from outside. */
export const NOTEBOOK_VIEW: Viewpoint = { camera: [0.29, 1.45, 0.74], target: [0.015, 0.955, 0.375] };

/** Seconds each part takes. */
export const NOTEBOOK_TIME = {
  float: 1.4,
  /** Hands from the keyboard to the book (they set off when it's this far over). */
  hands: 0.7,
  handsFrom: 0.5,
  /** Opening or closing the cover, and turning a page: reach for the edge, take it over, hand back. */
  cover: 1.7,
  page: 1.5,
} as const;
