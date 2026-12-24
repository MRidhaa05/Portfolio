import type { Interactable } from "@/modules/player";
import { matDesign, type MatDesignId } from "@/modules/assets";
import { creditLine } from "@/shared/config";
import { MAT_HOME } from "../config/prayerMat";
import { usePrayerMatStore, type MatPhase, type MatSpot } from "../model/prayerMat.store";

const LABEL = "Prayer mat";
const ID = { take: "prayer-mat:take", putBack: "prayer-mat:put-back", foldUp: "prayer-mat:fold-up" } as const;

/** Is this about the mat? */
export const isMatTask = (id: string | undefined) => !!id?.startsWith("prayer-mat:");

/** What E does with the mat right now, as first-person interactables. */
export function matInteractables(phase: MatPhase, spot: MatSpot | null, design: MatDesignId): Interactable[] {
  const [x, y, z] = MAT_HOME.position;
  // (The design is in the id because the prompt only changes when the id does.)
  if (phase === "home") return [{ id: `${ID.take}:${design}`, label: LABEL, usable: true, action: "Pick it up", credit: creditLine(matDesign(design).credit), position: [x, y, z] }];
  if (phase === "carried") return [{ id: ID.putBack, label: "Shelf", usable: true, action: "Put the mat back", position: [x, y, z], range: 1.6 }];
  if (phase === "laid" && spot) return [{ id: ID.foldUp, label: LABEL, usable: true, action: "Fold it up", position: [spot.x, spot.y, spot.z] }];
  return [];
}

/** Does what E asked for, if it was about the mat. */
export function handleMatTask(id: string): boolean {
  const mat = usePrayerMatStore.getState();
  if (id.startsWith(ID.take)) mat.take();
  else if (id === ID.putBack) mat.putBack();
  else if (id === ID.foldUp) mat.foldUp();
  else return false;
  return true;
}
