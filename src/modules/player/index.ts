/**
 * Public API of the `player` module — first-person movement (walk, run, jump,
 * interact). Scene-agnostic: the room passes in colliders, bounds and a spawn point.
 */
export { FirstPersonController, type FirstPersonControllerProps } from "./ui/FirstPersonController";
export { FirstPersonHud } from "./ui/FirstPersonHud";
export { usePlayerStore } from "./model/player.store";
export { PLAYER } from "./config/player";
export type { Bounds, Collider, Interactable, PlayerSpawn } from "./model/types";
