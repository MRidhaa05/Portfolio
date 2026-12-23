import { BED_CORNERS } from "@/modules/assets";
import type { Interactable } from "@/modules/player";
import { BED_PLACE } from "../config/layout";
import type { useBedStore } from "../model/bed.store";

type BedState = ReturnType<typeof useBedStore.getState>;

/** Interactable ids for making the bed (handled by the bed store, not by focusing an item). */
export const BED_TASK = { straighten: "bed-task:straighten", corner: "bed-task:corner:" } as const;
const CORNER_NAMES = ["foot, nightstand side", "foot, gym side", "head, nightstand side", "head, gym side"];
/** You have to walk up to each corner (metres along the floor). */
const CORNER_REACH = 1.15;

/** What you can do to the bed right now, as first-person interactables. */
export function bedTaskInteractables(bed: Pick<BedState, "spread" | "tucked">): Interactable[] {
  if (!bed.spread) {
    return [
      {
        id: BED_TASK.straighten,
        label: "Messy bed",
        usable: true,
        action: "Straighten the duvet",
        position: [BED_PLACE.x + 0.3, 0.6, BED_PLACE.z],
        range: 1.8,
      },
    ];
  }
  return BED_CORNERS.flatMap((corner, i) =>
    bed.tucked[i]
      ? []
      : [
          {
            id: `${BED_TASK.corner}${i}`,
            label: `Duvet corner (${CORNER_NAMES[i]})`,
            usable: true,
            action: "Tuck it in",
            position: [BED_PLACE.x + corner.x, 0.5, BED_PLACE.z + corner.z * 1.08] as [number, number, number],
            range: CORNER_REACH,
          },
        ],
  );
}
