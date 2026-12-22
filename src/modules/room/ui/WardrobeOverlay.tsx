"use client";

import { useMemo } from "react";
import { OUTFITS, useOutfitStore } from "@/modules/avatar";
import { ClothingRailHero, type RailGarment } from "@/shared/ui";
import { useRoomStore } from "../model/room.store";

/**
 * The clothing rail, shown over the room while the wardrobe is open. Opening a
 * piece puts it on your avatar (visible behind the rail and in the room).
 */
export function WardrobeOverlay() {
  const open = useRoomStore((s) => s.focusedId === "wardrobe");
  const outfitId = useOutfitStore((s) => s.outfitId);
  const wear = useOutfitStore((s) => s.wear);

  const items = useMemo<RailGarment[]>(
    () =>
      OUTFITS.map((outfit) => ({
        id: outfit.id,
        name: outfit.name,
        description: outfit.description,
        kind: "tee",
        color: outfit.top ?? "#1c1c1e",
        tag: outfit.id === outfitId ? "Wearing" : undefined,
        details: ["Tap to wear", outfit.bottom ? "New trousers colour" : "Black trousers"],
      })),
    [outfitId],
  );

  if (!open) return null;
  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0 max-h-[52vh] overflow-hidden rounded-t-3xl bg-background/85 shadow-2xl ring-1 ring-black/5 backdrop-blur-md">
      <ClothingRailHero
        items={items}
        eyebrow="Wardrobe"
        heading="What am I wearing today?"
        caption="Brush along the rail. Click a piece to put it on."
        hanger="wood"
        onOpenChange={(index) => {
          const outfit = index === null ? null : OUTFITS[index];
          if (outfit) wear(outfit.id);
        }}
      />
    </div>
  );
}
