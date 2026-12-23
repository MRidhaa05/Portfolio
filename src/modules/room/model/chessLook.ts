import * as THREE from "three";
import { create } from "zustand";
import { chess } from "@/modules/assets";

/** Your eyes in the chair opposite him, and what they rest on (board space, metres). */
export const SEAT = { eyes: [0, 0.82, 0.76], at: [0, 0.06, -0.12] } as const;
/** How far below the horizon you look when you face the board (radians, negative = down). */
const BOARD_PITCH = -Math.atan2(SEAT.eyes[1] - SEAT.at[1], SEAT.eyes[2] - SEAT.at[2]);
const deg = THREE.MathUtils.degToRad;

const TURN = {
  /** Radians per pixel dragged. */
  speed: 0.005,
  down: deg(-85) - BOARD_PITCH,
  up: deg(55) - BOARD_PITCH,
  /** Looking down at the board past this, it turns into the flat board… */
  flat: deg(-70) - BOARD_PITCH,
  /** …and leaning right in counts from here. */
  flatLeaning: deg(-58) - BOARD_PITCH,
  /** The board is in front of you up to this far to either side. */
  facing: 0.8,
};
/** Pixels to drag (as if lifting your head) to come back from the flat board. */
const LIFT = 90;
const LEAN = { back: -0.35, in: 1 };

/** Where your head is turned: 0 = facing the board. Read every frame, so it doesn't re-render anything. */
export const head = { yaw: 0, pitch: 0, lean: 0, nowYaw: 0, nowPitch: 0, nowLean: 0 };
let lift = 0;
/** The view has just changed: the rest of this drag does nothing. */
let spent = false;

/** Are you looking somewhere other than the board? */
export const useLookedAway = create<{ away: boolean }>(() => ({ away: false }));
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const note = () => {
  const away = Math.abs(wrap(head.yaw)) > 0.25 || Math.abs(head.pitch) > 0.25 || Math.abs(head.lean) > 0.2;
  if (away !== useLookedAway.getState().away) useLookedAway.setState({ away });
};

export function faceBoard() {
  // The short way round, however often you've turned.
  head.nowYaw = wrap(head.nowYaw);
  Object.assign(head, { yaw: 0, pitch: 0, lean: 0 });
  lift = 0;
  note();
}

export function setChessView(view: "seat" | "flat") {
  spent = true;
  faceBoard();
  chess.useChessStore.setState({ view });
}

/** A new drag begins. */
export const beginTurn = () => {
  spent = false;
  lift = 0;
};

/** Turn your head by a drag (pixels). Far enough down, the flat board takes over; up again leaves it. */
export function turnHead(dx: number, dy: number) {
  if (spent) return;
  if (chess.useChessStore.getState().view === "flat") {
    lift = Math.max(0, lift + dy);
    if (lift > LIFT) setChessView("seat");
    return;
  }
  head.yaw += dx * TURN.speed;
  head.pitch = THREE.MathUtils.clamp(head.pitch + dy * TURN.speed, TURN.down, TURN.up);
  note();
  if (head.pitch <= TURN.flat && Math.abs(wrap(head.yaw)) < TURN.facing) setChessView("flat");
}

/** Lean in (positive) or back. */
export function lean(by: number) {
  if (chess.useChessStore.getState().view === "flat") {
    if (by < -0.02) setChessView("seat");
    return;
  }
  head.lean = THREE.MathUtils.clamp(head.lean + by, LEAN.back, LEAN.in);
  note();
  if (head.lean >= LEAN.in && head.pitch < TURN.flatLeaning && Math.abs(wrap(head.yaw)) < TURN.facing) setChessView("flat");
}
