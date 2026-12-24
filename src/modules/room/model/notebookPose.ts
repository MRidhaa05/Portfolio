import * as THREE from "three";
import type { AvatarHandAim } from "@/modules/avatar";

type Point = [number, number, number];

/** Your avatar's hands on the notebook (world space), updated every frame while he has it. */
export const notebookHands: { left: Point; right: Point; aims: { left: AvatarHandAim; right: AvatarHandAim } } = {
  left: [0, 0, 0],
  right: [0, 0, 0],
  aims: { left: { fingers: [0, 0, -1], palm: [0, -1, 0] }, right: { fingers: [0, 0, -1], palm: [0, -1, 0] } },
};

/** What he looks at: the book, or the page he's turning (null = nothing special). */
export const notebookGaze: { current: THREE.Vector3 | null } = { current: null };

/** The middle of the book, for looking through his eyes (null = not reading at the desk). */
export const notebookFocus: { current: THREE.Vector3 | null } = { current: null };
