import type { Vec3 } from "@/shared/three";
import { ROOM } from "./room";

/**
 * The ceiling: a lowered border all round, a raised middle with walnut beams across it,
 * a hidden strip light around its edge and a ring light in the centre. Metres; X/Z are
 * room coordinates.
 */
export const CEILING = {
  /** Width of the lowered border, and how far it comes down. */
  border: 1.8,
  drop: 0.1,
  /** Beams run front to back at these X positions. */
  beams: { x: [-3.3, -1.1, 1.1, 3.3], width: 0.13, depth: 0.075 },
  ring: { radius: 0.7, height: 2.82 },
} as const;

/** The raised middle runs from -TRAY to +TRAY both ways. */
export const TRAY = ROOM.width / 2 - CEILING.border;

const ROW = 5.1; // the line the small lights sit on, down the middle of the border

/** Small recessed lights [x, z], lined up with what stands below them. */
export const DOWNLIGHTS: [number, number][] = [
  // Back: wardrobe, either side of the desk, either side of the chess table.
  [-4.4, -ROW], [-2, -ROW], [-0.4, -ROW], [2.4, -ROW], [3.8, -ROW],
  // Left: either side of the bed, then the gym.
  [-ROW, -1.9], [-ROW, -0.1], [-ROW, 2.9],
  // Right: bookshelf, either side of the music TV, door.
  [ROW, -3.4], [ROW, -1.4], [ROW, 0.6], [ROW, 3.6],
  // Front: gym, deadlift platform, and the way in.
  [-4.5, ROW], [-2.7, ROW], [0, ROW], [2.7, ROW],
];

/**
 * The light the small lights really give: one wide beam per area, because a real light
 * for each of them would be far too slow.
 */
export const DOWNLIGHT_BEAMS: { position: Vec3; intensity: number }[] = [
  { position: [-4.6, 0, -1.4], intensity: 9 }, // bed
  { position: [-1.4, 0, -4.8], intensity: 9 }, // desk and wardrobe
  { position: [3.4, 0, -4.5], intensity: 10 }, // chess and bookshelf
  { position: [-3.4, 0, 3.6], intensity: 12 }, // gym
];
