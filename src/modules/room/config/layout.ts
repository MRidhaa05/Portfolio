import { BED, CAFE_TABLE_HEIGHT, DESK, MOUSE } from "@/modules/assets";
import type { PlacedItem } from "../model/types";

/**
 * THE ROOM LAYOUT — edit this file to arrange the room.
 *
 * Coordinates are metres. Origin = centre of the floor (the room is 12 × 12 m).
 *   +X → right   (right wall at x = 6)
 *   +Y → up      (ceiling height 3.2)
 *   +Z → toward the viewer (back wall at z = -6, left wall at x = -6; the front is open)
 *
 * Zones: wardrobe and gaming desk on the back wall, chess nook by the window
 * (back right), anime posters over the bed (left wall), music wall and projects
 * bookshelf (right wall), door (right wall, near the front), gym in the front-left corner.
 *
 * Add an object: register it in `modules/assets/registry.ts`, then add an
 * entry here. Rotation is in radians (Math.PI = 180°).
 */
const WALL = 6;

// Gaming desk against the back wall; the chair pulled up to it.
const desk = { x: -1.2, z: -WALL + DESK.depth / 2 + 0.02 };
const SEAT_DISTANCE = DESK.depth / 2 + 0.25; // desk centre → chair seat centre
const SEAT_X = -0.05; // in front of the keyboard, within easy reach of the mouse

// Chess nook in front of the window: a small table, you on the left, an empty chair opposite.
const chess = { x: 3.1, z: -4.5 };
const CHESS_SEAT = 0.68; // table centre → armchair seat centre
const CHESS_SIT = 0.57; // …and where your character sits: forward on it, so he reaches the far side

// Gym: rubber floor in the front-left corner, rack on the left wall, bench, deadlift platform.
const gym = { x: -3.6, z: 3.8 };
/** Mirror feet → corner, along each wall: (0.41 m to the wall line + 0.233 m lean) / √2. */
const MIRROR_CORNER = (0.41 + 0.233) / Math.SQRT2;

// Left wall: posters (your own images in public/posters).
const POSTER = { width: 0.6, height: 0.9 } as const;
const posters = [-2.15, -1.0, 0.15].map((z, i) => ({
  id: `poster-${i + 1}`,
  asset: "pictureFrame" as const,
  label: "Poster — click for a closer look",
  position: [-WALL + 0.005, 1.85, z] as [number, number, number],
  rotation: [0, Math.PI / 2, 0] as [number, number, number],
  options: { src: `/posters/poster-${i + 1}.jpg`, label: `Poster ${i + 1}`, ...POSTER },
}));

// Right wall: the music TV, record player and speakers, album covers around the TV.
const music = { z: -0.4, tvY: 1.6 };
const COVER = 0.46;
const covers: [number, number][] = [
  [music.z - 1.4, 2.0],
  [music.z - 1.4, 1.35],
  [music.z + 1.4, 2.0],
  [music.z + 1.4, 1.35],
  [music.z, 2.55],
];

// Bed: headboard against the left wall, under the posters. You wake up here.
export const BED_PLACE = { x: -WALL + BED.length / 2 + 0.02, z: -1.0 };

/** Shelves on the right of the bed as you look at it, clear of the nightstand. The folded prayer mat is kept on the lower one (config/prayerMat.ts). */
export const BED_SHELVES = { x: -WALL + 0.002, z: -3.6 };

export const roomLayout: PlacedItem[] = [
  { id: "bed", asset: "bed", position: [BED_PLACE.x, 0, BED_PLACE.z] },
  ...posters,
  {
    id: "music-tv",
    asset: "wallTv",
    label: "Music — click to choose what plays",
    position: [WALL - 0.005, music.tvY, music.z],
    rotation: [0, -Math.PI / 2, 0],
  },
  { id: "hifi", asset: "mediaConsole", position: [WALL - 0.23, 0, music.z], rotation: [0, -Math.PI / 2, 0] },
  ...covers.map(([z, y], i) => ({
    id: `cover-${i + 1}`,
    asset: "pictureFrame" as const,
    label: "Album cover",
    position: [WALL - 0.005, y, z] as [number, number, number],
    rotation: [0, -Math.PI / 2, 0] as [number, number, number],
    options: { src: `/music/covers/cover-${i + 1}.jpg`, label: `Album ${i + 1}`, width: COVER, height: COVER, frame: "#111113" },
  })),
  // --- Gaming desk ---------------------------------------------------------
  {
    id: "desk",
    asset: "desk",
    label: "My computer — click to sit down",
    position: [desk.x, 0, desk.z],
    station: {
      position: [SEAT_X, 0, SEAT_DISTANCE],
      facing: Math.PI,
      posture: "seated",
      lookAt: [-0.06, 0.99, -0.19], // the monitor's centre
      exitDistance: 0.85,
      // Left hand on the RGB keyboard, right hand on the mouse beside it (palm on its back).
      // Targets are wrists: the left wrist rests at the keyboard's front edge so the fingers
      // land on the keys; the right wrist sits a hand's length behind the mouse so the palm
      // is on its back and the fingers on its buttons.
      hands: { left: [-0.14, 0.78, 0.215], right: [MOUSE.x, DESK.height + 0.05, MOUSE.z + 0.075] },
    },
  },
  { id: "desk-chair", asset: "officeChair", position: [desk.x + SEAT_X, 0, desk.z + SEAT_DISTANCE], rotation: [0, Math.PI, 0] },
  // Tower on the desk's right-hand end, glass side turned to face the room — you see
  // the parts from the chair and when you walk in.
  {
    id: "gaming-pc",
    asset: "gamingPc",
    label: "Gaming PC — click for a closer look",
    position: [desk.x + DESK.width / 2 - 0.31, DESK.height, desk.z - 0.2],
    rotation: [0, -Math.PI / 2, 0],
    // Close-up through the glass (in the PC's own, turned space).
    viewpoint: { camera: [0.85, 0.42, 0.3], target: [0, 0.24, 0] },
  },

  // --- Wardrobe (back wall, left) ----------------------------------------------
  {
    id: "wardrobe",
    asset: "wardrobe",
    label: "Wardrobe — change your outfit",
    position: [-4.4, 0, -WALL + 0.31],
    // You stand in front of the open wardrobe, facing out, so you can see your outfit.
    // (To one side, so you don't hide what's inside. Leaving, you step forward, away from the doors.)
    station: { position: [-0.55, 0, 1.0], facing: 0, lookAt: [0, 1.2, 0], exitDistance: -0.7 },
  },

  // --- Chess nook ------------------------------------------------------------
  { id: "chess-table", asset: "cafeTable", position: [chess.x, 0, chess.z] },
  {
    id: "chess",
    asset: "chessSet",
    label: "Chess — click to play me",
    position: [chess.x, CAFE_TABLE_HEIGHT, chess.z],
    // Black faces your armchair (to the left of the table).
    rotation: [0, Math.PI / 2, 0],
    // He sits here; you sit opposite (the camera: ui/chess/ChessSeat.tsx) and get up beside your own chair.
    station: {
      position: [0, 0, -CHESS_SIT],
      facing: 0,
      posture: "seated",
      exit: [-0.75, 0, 1.15],
      floor: 0.02, // the table's round base plate
      // Hands on the edge of the table while he waits.
      hands: {
        left: [0.15, 0.04, -0.375],
        right: [-0.15, 0.04, -0.375],
        aims: { left: { fingers: [-0.8, -0.12, 0.6], palm: [0, -1, 0] }, right: { fingers: [0.8, -0.12, 0.6], palm: [0, -1, 0] } },
      },
    },
  },
  { id: "chess-chair", asset: "armchair", position: [chess.x - CHESS_SEAT, 0, chess.z], rotation: [0, Math.PI / 2, 0] },
  { id: "chess-chair-2", asset: "armchair", position: [chess.x + CHESS_SEAT, 0, chess.z], rotation: [0, -Math.PI / 2, 0] },

  // --- Gym -------------------------------------------------------------------
  { id: "gym-floor", asset: "gymFloor", position: [gym.x, 0, gym.z] },
  {
    id: "dumbbells",
    asset: "dumbbellRack",
    label: "Dumbbells",
    position: [-WALL + 0.3, 0.01, gym.z - 0.9],
    rotation: [0, Math.PI / 2, 0],
    // The dumbbell game (config/dumbbells.ts): you stand in front of the rack, facing the
    // front of the room (local -X here is world +Z), and the camera watches from the front.
    station: { position: [0, 0, 0.8], facing: -Math.PI / 2, lookAt: [-1.4, 1.1, 0.8], exitDistance: 0.4 },
    // Camera out in the room, in front of you and to the side, far enough back to see you
    // head to toe with both dumbbells. (The camera is kept inside the walls, so a camera
    // "beyond" the front edge would get pulled in close — keep viewpoints well inside.)
    viewpoint: { camera: [-2.3, 1.4, 2.1], target: [0, 0.92, 0.8] },
  },
  {
    id: "bench",
    asset: "weightBench",
    position: [-4.25, 0.01, gym.z - 0.9],
    // Seated dumbbell work: astride the front end of the bench, facing the front of the room.
    station: { position: [0, 0, 0.32], facing: 0, posture: "seated", lookAt: [0, 1.0, 1.6], exitDistance: 0.45 },
    viewpoint: { camera: [1.55, 1.4, 2.1], target: [0, 0.85, 0.32] },
  },
  // Plate tree in the strip between the platform and the front of the room, at its far end.
  { id: "plate-tree", asset: "plateTree", label: "Plate tree", position: [-1.95, 0.01, 5.45] },
  {
    id: "deadlift",
    asset: "deadliftPlatform",
    label: "Deadlift platform — click to lift",
    position: [-2.7, 0.01, gym.z - 0.05], // set back to leave room for the plate tree in front of it
    // The deadlift game (see config/deadlift.ts): you stand on the platform behind the bar.
    station: { position: [0, 0, 0.09], facing: 0, elevation: 0.05, lookAt: [0, 0.6, 0.15], exitDistance: 0.6 },
    // Side-on three-quarter view of the whole lift, bar to head (the classic way to judge a deadlift).
    viewpoint: { camera: [2.2, 1.6, 1.05], target: [0, 0.55, 0.1] },
  },

  // --- Furnishing (downloaded models) -----------------------------------------
  // Nightstand with a lamp at the head of the bed.
  { id: "nightstand", asset: "nightstand", position: [-WALL + 0.32, 0, BED_PLACE.z - BED.width / 2 - 0.36], rotation: [0, Math.PI / 2, 0] },
  // Flexing mirror: full-length, standing diagonally across the gym's front-left corner so
  // the corner line runs down the middle behind it. It leans back until its top corners
  // are 1 cm off each wall (its top back is ~0.23 m behind its feet, half its width is 0.4 m).
  { id: "mirror", asset: "mirror", position: [-WALL + MIRROR_CORNER, 0.012, WALL - MIRROR_CORNER], rotation: [0, (3 * Math.PI) / 4, 0] },
  // Curtains either side of the window, a rug under the chess nook, a reading lamp.
  { id: "curtains", asset: "curtains", position: [3.1, 0, -WALL + 0.12] },
  { id: "chess-rug", asset: "roundRug", position: [chess.x, 0.003, chess.z] },
  { id: "floor-lamp", asset: "floorLamp", position: [0.45, 0, -WALL + 0.35] },
  // Projects bookshelf on the right wall, between the music wall and the window corner (books: room/ui/ProjectBooks.tsx)
  { id: "bookshelf", asset: "bookshelf", label: "Bookshelf — my projects", position: [WALL - 0.02, 0, -3.4], rotation: [0, -Math.PI / 2, 0] },
  { id: "bed-shelves", asset: "wallShelves", position: [BED_SHELVES.x, 0, BED_SHELVES.z], rotation: [0, Math.PI / 2, 0] },
  // The way in: right wall, near the front.
  { id: "door", asset: "door", position: [WALL - 0.002, 0, 3.6], rotation: [0, -Math.PI / 2, 0] },
];
