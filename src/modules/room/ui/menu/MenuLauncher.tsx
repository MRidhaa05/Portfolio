"use client";

import { usePlayerStore } from "@/modules/player";
import { QUESTS } from "../../content/quests";
import { isClaimable } from "../../lib/progress";
import { useProgressStore } from "../../model/progress.store";
import { useMenuStore } from "../../model/menu.store";
import { useRoomStore } from "../../model/room.store";
import { openSystemMenu } from "./actions";
import { MenuIcon } from "./MenuIcon";
import { saoBadge, saoRound } from "./styles";

/**
 * How visitors find the menu: a round button in the corner of the overview, and a
 * small "M · Menu" reminder while walking around.
 */
export function MenuLauncher() {
  const mode = useRoomStore((s) => s.mode);
  const locked = usePlayerStore((s) => s.locked);
  const closed = useMenuStore((s) => s.phase === "closed" && !s.travel);
  const rewards = useProgressStore((s) => QUESTS.filter((q) => isClaimable(s, q)).length);
  if (!closed || mode === "waking") return null;

  if (mode === "firstPerson") {
    if (!locked) return null;
    return (
      <p className="pointer-events-none absolute right-5 bottom-5 z-10 flex items-center gap-2 rounded-full bg-neutral-900/55 px-3 py-1.5 text-[11px] text-white/90 backdrop-blur-sm">
        <kbd className="rounded bg-white/20 px-1.5 font-sans">M</kbd> Menu
        {rewards > 0 && <span className="rounded-full bg-[#4fc3ff] px-1.5 font-semibold text-[#04182b]">{rewards} to claim</span>}
      </p>
    );
  }

  return (
    <div className="pointer-events-auto absolute right-5 bottom-5 z-10 flex items-center gap-3 sm:right-8 sm:bottom-8">
      <span className="hidden rounded-[3px] bg-white/80 px-2 py-1 text-[10.5px] font-semibold tracking-[0.2em] text-[#6a6a70] uppercase shadow-sm pointer-fine:inline">
        Menu · M
      </span>
      <button type="button" aria-label="Open the system menu" className={`${saoRound} relative`} onClick={openSystemMenu}>
        <MenuIcon name="swipe" className="h-6 w-6" />
        {rewards > 0 && <span className={saoBadge}>{rewards}</span>}
      </button>
    </div>
  );
}
