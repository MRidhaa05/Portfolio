"use client";

import { useEffect } from "react";
import { CUSTOM_OUTFIT, outfitById, OUTFITS, PIECES, useOutfitStore } from "@/modules/avatar";
import { OUTFIT_BONUS } from "../../content/quests";
import { STATS } from "../../lib/progress";
import { useMenuStore } from "../../model/menu.store";
import { menuSound, travelToItem } from "./actions";
import { CharacterView } from "./CharacterStage";
import { MenuIcon } from "./MenuIcon";
import { saoRow } from "./styles";
import { GarmentThumb } from "../GarmentThumb";
import { bonusText } from "./useCharacter";

/** Equipment: point at an outfit and your character tries it on; click to wear it. */
export function EquipmentPanel() {
  const outfitId = useOutfitStore((s) => s.outfitId);
  const wear = useOutfitStore((s) => s.wear);
  const mix = useOutfitStore((s) => s.mix);
  const trying = useMenuStore((s) => s.trying);
  const tryOn = useMenuStore((s) => s.tryOn);
  useEffect(() => () => useMenuStore.getState().tryOn(null), []);

  // What would change if you put on the one you're pointing at.
  const from = OUTFIT_BONUS[outfitId] ?? {};
  const to = OUTFIT_BONUS[trying ?? outfitId] ?? {};
  const changes = STATS.map((s) => ({ short: s.short, by: (to[s.id] ?? 0) - (from[s.id] ?? 0) })).filter((c) => c.by !== 0);

  return (
    <div className="px-0.5">
      <CharacterView className="h-48 lg:hidden" />
      <ul className="grid grid-cols-2 gap-1.5" onMouseLeave={() => tryOn(null)}>
        {[...OUTFITS, ...(mix ? [outfitById(CUSTOM_OUTFIT, mix)] : [])].map((outfit) => {
          const [name, style] = outfit.name.split(" · ");
          const on = outfit.id === outfitId;
          return (
            <li key={outfit.id}>
              <button
                type="button"
                data-row
                aria-pressed={on}
                title={outfit.description}
                onMouseEnter={() => {
                  tryOn(outfit.id);
                  menuSound("hover");
                }}
                onFocus={() => tryOn(outfit.id)}
                onClick={() => {
                  wear(outfit.id);
                  menuSound("equip");
                }}
                className={`flex h-full w-full flex-col gap-1.5 rounded-[4px] p-2.5 text-left ring-1 transition-colors focus-visible:outline-none ${on ? "bg-linear-to-b from-[#ffd88e] to-[#ffae3d] text-[#4a2f00] ring-[#e08300]/50" : trying === outfit.id ? "bg-[#fff1d6] text-[#4a4a50] ring-[#f29100]" : "bg-white/75 text-[#4a4a50] ring-black/[0.06]"}`}
              >
                <span className="flex items-center gap-1 [&>*]:h-auto! [&>*]:min-w-0 [&>*]:shrink!">
                  {PIECES.map((piece) => (
                    <GarmentThumb key={piece} piece={piece} style={outfit.look[piece]} size={38} />
                  ))}
                </span>
                <span className="block w-full leading-tight">
                  <span className="flex items-center justify-between text-[12.5px] font-semibold">
                    {name}
                    {on && <MenuIcon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />}
                  </span>
                  <span className="block text-[11px] opacity-80">{style}</span>
                </span>
                <span className={`text-[11px] font-semibold tabular-nums ${on ? "" : "text-[#a86200]"}`}>{bonusText(OUTFIT_BONUS[outfit.id])}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 flex min-h-[20px] items-center gap-3 px-1 text-[11.5px] font-semibold tabular-nums">
        {changes.length ? (
          changes.map((c) => (
            <span key={c.short} className={c.by > 0 ? "text-[#2c8a2a]" : "text-[#c23a2b]"}>
              {c.short} {c.by > 0 ? `+${c.by}` : `−${-c.by}`}
            </span>
          ))
        ) : (
          <span className="font-normal text-[#77777d]">Point at an outfit to try it on, click to wear it.</span>
        )}
      </p>
      <button type="button" data-row className={`${saoRow} mt-1.5`} onClick={() => travelToItem("wardrobe")}>
        <MenuIcon name="hanger" className="h-4 w-4" />
        Make your own at the wardrobe
      </button>
    </div>
  );
}
