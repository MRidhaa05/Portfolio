import { creditLine } from "@/shared/config";
import { getAsset } from "@/modules/assets";
import type { Collider, Interactable } from "@/modules/player";
import type { PlacedItem } from "../model/types";
import { getMeasured } from "./bounds";

/**
 * Collision boxes for the room. Each solid item uses its real shape — one box per mesh,
 * measured from the loaded models (see lib/bounds.ts) — so you can't walk through
 * anything you can see. Until an item has been measured, its declared size stands in.
 */
export function buildColliders(layout: PlacedItem[]): Collider[] {
  return layout.flatMap((item) => {
    const asset = getAsset(item.asset);
    if (asset.solid === false) return [];
    const boxes = getMeasured(item.id);
    if (boxes?.length) {
      return boxes.map((b) => ({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z, bottom: b.min.y, top: b.max.y }));
    }
    const scale = item.scale ?? 1;
    const [width, height, depth] = asset.size.map((v) => v * scale);
    const angle = item.rotation?.[1] ?? 0;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const halfX = (width * cos + depth * sin) / 2;
    const halfZ = (width * sin + depth * cos) / 2;
    const [x, y, z] = item.position;
    return [{ minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ, bottom: y, top: y + height }];
  });
}

/**
 * Things the first-person player can aim at (aimed at their centre): focusable items
 * ("E" to use them) and credited models (just their name and who made the model).
 */
export function buildInteractables(layout: PlacedItem[]): Interactable[] {
  return layout.flatMap((item) => {
    const asset = getAsset(item.asset);
    const usable = asset.focusable !== false;
    const credit = creditLine(asset.credit);
    if (!usable && !credit) return [];
    const [x, y, z] = item.position;
    return [
      {
        id: item.id,
        label: asset.name,
        usable,
        action: usable ? asset.action : undefined,
        credit,
        position: [x, y + (asset.size[1] * (item.scale ?? 1)) / 2, z],
      },
    ];
  });
}
