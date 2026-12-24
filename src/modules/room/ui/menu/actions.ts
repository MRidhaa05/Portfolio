import { usePlayerStore } from "@/modules/player";
import { WAKE_SPAWN } from "../../config/wake";
import type { QuestDef } from "../../lib/progress";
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

/** Take a quest's Go button: to the item, or wherever the quest is done. */
export function goToQuest(go: NonNullable<QuestDef["go"]>) {
  const room = useRoomStore.getState();
  if (go.to === "item") return travelToItem(go.id);
  if (go.to === "overview") {
    closeSystemMenu(false);
    useRoomStore.setState({ mode: "overview", focusedId: null, avatarReach: null });
    return;
  }
  // On foot: beside the bed, or wherever you already are. Asleep, you wake up first.
  if (go.to === "walk" && room.mode === "firstPerson") return closeSystemMenu();
  closeSystemMenu(false);
  room.enterFirstPerson();
  if (!room.awake) return;
  if (go.to === "bed") useRoomStore.setState({ playerSpawn: WAKE_SPAWN, spawnCount: room.spawnCount + 1 });
  // Capture the mouse once you're there (still inside this click's user gesture).
  window.setTimeout(() => usePlayerStore.getState().requestLock(), 60);
}

/** "Log out": go back to bed. Walking around again plays the wake-up intro. */
export function logOut() {
  menuSound("confirm");
  closeSystemMenu(false);
  useRoomStore.setState({ awake: false, mode: "overview", focusedId: null, avatarReach: null, playerSpawn: null });
}
