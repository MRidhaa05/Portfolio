import type { Interactable } from "@/modules/player";
import { creditLine } from "@/shared/config";
import { MAT_HOME } from "../config/prayerMat";
import { usePrayerMatStore, type MatPhase, type MatSpot } from "../model/prayerMat.store";

const LABEL = "Prayer mat";
const ID = { take: "prayer-mat:take", putBack: "prayer-mat:put-back", foldUp: "prayer-mat:fold-up" } as const;

/** What E does with the mat right now, as first-person interactables. */
export function matInteractables(phase: MatPhase, spot: MatSpot | null): Interactable[] {
  const [x, y, z] = MAT_HOME.position;
  if (phase === "home") return [{ id: ID.take, label: LABEL, usable: true, action: "Pick it up", credit: creditLine("prayerRug"), position: [x, y, z] }];
  if (phase === "carried") return [{ id: ID.putBack, label: "Side table", usable: true, action: "Put the mat back", position: [x, y, z], range: 1.6 }];
  if (phase === "laid" && spot) return [{ id: ID.foldUp, label: LABEL, usable: true, action: "Fold it up", position: [spot.x, spot.y, spot.z] }];
  return [];
}

/** Does what E asked for, if it was about the mat. */
export function handleMatTask(id: string): boolean {
  const mat = usePrayerMatStore.getState();
  if (id === ID.take) mat.take();
  else if (id === ID.putBack) mat.putBack();
  else if (id === ID.foldUp) mat.foldUp();
  else return false;
  return true;
}
