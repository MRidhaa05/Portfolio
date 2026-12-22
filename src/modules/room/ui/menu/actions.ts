import { usePlayerStore } from "@/modules/player";
import { playMenuSound, type MenuSound } from "../../lib/menuSounds";
import { useMenuStore } from "../../model/menu.store";
import { useRoomStore } from "../../model/room.store";

/** Plays a menu chime (unless sounds are off in Settings). */
export function menuSound(sound: MenuSound) {
  if (useMenuStore.getState().sounds) playMenuSound(sound);
}

/** Open the system menu (frees the mouse if you're walking around). */
export function openSystemMenu() {
  const room = useRoomStore.getState();
  if (room.mode === "waking" || room.entering) return;
  const menu = useMenuStore.getState();
  if (menu.phase === "open" || menu.travel) return;
  if (document.pointerLockElement) document.exitPointerLock();
  menu.show();
  menuSound("open");
}

/**
 * Close the menu. `resume` re-captures the mouse when you were walking around —
 * only from a click or key press (browsers need a user gesture for that).
 */
export function closeSystemMenu(resume = true) {
  const menu = useMenuStore.getState();
  if (menu.phase !== "open") return;
  menu.hide();
  menuSound("close");
  if (resume && useRoomStore.getState().mode === "firstPerson") usePlayerStore.getState().requestLock();
}

/** Jump to an item in the room (seen through your eyes if you were walking around). */
export function travelToItem(id: string) {
  const room = useRoomStore.getState();
  closeSystemMenu(false);
  room.focus(id, room.mode === "firstPerson" ? "firstPerson" : "thirdPerson");
}

/** Flash the screen, then open a page (e.g. the portfolio). */
export function travelToPage(href: string) {
  menuSound("confirm");
  if (document.pointerLockElement) document.exitPointerLock();
  useMenuStore.getState().travelTo(href);
}

/** "Log out": go back to bed. Walking around again plays the wake-up intro. */
export function logOut() {
  menuSound("confirm");
  closeSystemMenu(false);
  useRoomStore.setState({ awake: false, mode: "overview", focusedId: null, avatarReach: null, playerSpawn: null });
}
