import type { AvatarReach } from "@/modules/avatar";
import type { Object3D } from "three";
import type { PlayerSpawn } from "@/modules/player";
import { create } from "zustand";
import { WAKE_SPAWN } from "../config/wake";
import { stationOf, stationSpawn } from "../lib/station";

/**
 * `overview`: orbit camera around the room. `waking`: the wake-up intro (the first
 * time you step in). `firstPerson`: walk around inside it.
 */
export type RoomMode = "overview" | "waking" | "firstPerson";

/**
 * How a focused item is shown: `thirdPerson` = the orbit camera's close-up (you can
 * see your avatar); `firstPerson` = through your avatar's eyes (used when you walked
 * up to the item yourself); `pulledBack` = you walked up to it, then scrolled out of
 * your own eyes to watch from behind (in the gym).
 */
export type FocusView = "thirdPerson" | "firstPerson" | "pulledBack";

/**
 * Room UI state. Kept deliberately tiny — anything an individual asset needs
 * (e.g. chess positions) lives inside that asset, not here.
 */
interface RoomState {
  mode: RoomMode;
  /** True once the visitor has walked around; the orbit camera then flies back in instead of jumping. */
  hasWalked: boolean;
  /** Id of the placed item the camera is zoomed in on, or null. */
  focusedId: string | null;
  /** Latest hand gesture your avatar should play (e.g. moving a chess piece). */
  avatarReach: AvatarReach | null;
  setAvatarReach: (reach: AvatarReach | null) => void;
  focusView: FocusView;
  /** Where first person starts next time (null = the room's spawn point). */
  playerSpawn: PlayerSpawn | null;
  /** Goes up to put you somewhere else while you're already walking around. */
  spawnCount: number;
  focus: (id: string, view?: FocusView) => void;
  clearFocus: () => void;
  /** Scroll out of your own eyes to watch from behind, or back into them. */
  pullBack: (back: boolean) => void;
  /** False until you've woken up (you start asleep in bed). */
  awake: boolean;
  /** How far the duvet has been thrown off during the wake-up intro (0–1). */
  blanket: number;
  /** `performance.now()` when the wake-up intro started (shared by the 3D scene and its overlay). */
  wakeStart: number;
  /** End (or skip) the wake-up intro: you're on your feet beside the bed. */
  finishWaking: () => void;
  enterFirstPerson: () => void;
  exitFirstPerson: () => void;
  /** Set while the camera flies into a screen to open a page (e.g. the computer → /portfolio). */
  entering: { href: string; screen: Object3D } | null;
  enter: (href: string, screen: Object3D) => void;
}

export const useRoomStore = create<RoomState>()((set) => ({
  mode: "overview",
  hasWalked: false,
  focusedId: null,
  avatarReach: null,
  setAvatarReach: (avatarReach) => set({ avatarReach }),
  focusView: "thirdPerson",
  playerSpawn: null,
  spawnCount: 0,
  // Focusing always hands the camera to the orbit rig, which flies to the close-up
  // (or to your avatar's eyes for a first-person focus).
  focus: (id, view = "thirdPerson") => set({ focusedId: id, focusView: view, mode: "overview" }),
  // Leaving a first-person focus puts you back on your feet, a step back from the item.
  clearFocus: () =>
    set((s) => {
      const station = s.focusView !== "thirdPerson" ? stationOf(s.focusedId) : null;
      if (!station) return { focusedId: null, avatarReach: null };
      return { focusedId: null, avatarReach: null, mode: "firstPerson", playerSpawn: stationSpawn(station) };
    }),
  pullBack: (back) => set((s) => (s.focusView === "thirdPerson" ? s : { focusView: back ? "pulledBack" : "firstPerson" })),
  awake: false,
  blanket: 0,
  wakeStart: 0,
  finishWaking: () => set({ awake: true, mode: "firstPerson", hasWalked: true, playerSpawn: WAKE_SPAWN }),
  // The first time, you wake up in bed first.
  enterFirstPerson: () =>
    set((s) =>
      s.awake
        ? { mode: "firstPerson", focusedId: null, hasWalked: true, playerSpawn: null }
        : { mode: "waking", focusedId: null, avatarReach: null, blanket: 0, wakeStart: performance.now() },
    ),
  exitFirstPerson: () => set({ mode: "overview" }),
  entering: null,
  enter: (href, screen) => set({ entering: { href, screen } }),
}));
