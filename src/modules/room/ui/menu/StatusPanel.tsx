"use client";

import { MUSIC, useMusicStore } from "@/modules/music";
import { lookColours, outfitById, useOutfitStore } from "@/modules/avatar";
import { siteConfig } from "@/shared/config";
import { TIME_OF_DAY } from "../../config/timeOfDay";
import { OUTFIT_BONUS } from "../../content/quests";
import { EXHAUSTED } from "../../lib/progress";
import { useEnvironmentStore } from "../../model/environment.store";
import { useMenuStore } from "../../model/menu.store";
import { CharacterView } from "./CharacterStage";
import { MenuIcon } from "./MenuIcon";
import { saoPanel } from "./styles";
import { bonusText, useCharacter } from "./useCharacter";

/** A labelled bar (HP, XP). */
export function Bar({ label, value, max, fill }: { label: string; value: number; max: number; fill: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-5 text-[10px] font-bold tracking-widest text-[#6d6d74]">{label}</span>
      <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="relative h-[7px] flex-1 overflow-hidden rounded-full bg-black/10 ring-1 ring-black/5">
        <div className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ${fill}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </div>
      <span className="min-w-[56px] text-right text-[10px] font-semibold text-[#6d6d74] tabular-nums">
        {value}/{max}
      </span>
    </div>
  );
}

/**
 * The character window on the left of the menu: you, in 3D and in what you're wearing
 * (or trying on), with your name, title, level, HP and XP.
 */
export function StatusPanel() {
  const { level, xp, xpGoal, hp, can, title, outfit } = useCharacter();
  const trying = useMenuStore((s) => s.trying);
  const time = useEnvironmentStore((s) => s.time);
  const live = useEnvironmentStore((s) => s.live);
  const channelId = useMusicStore((s) => s.channelId);
  const playing = useMusicStore((s) => s.playing);
  const song = useMusicStore((s) => s.song);
  const channel = MUSIC.find((c) => c.id === channelId);
  const preset = TIME_OF_DAY[time];
  const mix = useOutfitStore((s) => s.mix);
  const shown = trying ? outfitById(trying, mix) : outfit;
  const [top, bottom, shoes] = lookColours(shown.look);
  const previewing = shown.id !== outfit.id;
  const tired = hp < can.maxHp * EXHAUSTED.below;

  const slots = [
    { label: "Top", color: top, y: "31%" },
    { label: "Bottom", color: bottom, y: "59%" },
    { label: "Shoes", color: shoes, y: "87%" },
  ];

  return (
    <section aria-label="Character" className={`${saoPanel} sao-slide-left flex h-[min(560px,calc(100dvh-48px))] w-[300px] flex-col overflow-hidden`}>
      <header className="space-y-1.5 border-b border-black/[0.07] px-4 pt-3 pb-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="truncate text-[16px] font-semibold tracking-wide text-[#3d3d42]">{siteConfig.name}</h2>
          <span className="shrink-0 text-[12px] font-bold tracking-widest text-[#e08300]">LV. {level}</span>
        </div>
        <p className="truncate text-[11px] text-[#77777d]">
          {title.name} · {siteConfig.role}
        </p>
        <Bar label="HP" value={hp} max={can.maxHp} fill={tired ? "bg-linear-to-b from-[#ff9d8a] to-[#dd4433]" : "bg-linear-to-b from-[#9ef07a] to-[#3fb83a]"} />
        <Bar label="XP" value={xp} max={xpGoal} fill="bg-linear-to-b from-[#ffd37a] to-[#f29100]" />
      </header>

      <div className="relative min-h-0 flex-1 bg-[radial-gradient(ellipse_at_50%_42%,#fff_0%,#eceef3_58%,#d7dae3_100%)]">
        <CharacterView className="absolute inset-0" />
        {slots.map((slot) => (
          <div key={slot.label} className="pointer-events-none absolute right-0 flex -translate-y-1/2 items-center gap-1.5 pr-3" style={{ top: slot.y }}>
            <span aria-hidden className="h-px w-7 bg-[#ff9f1c]" />
            <span className="h-4 w-4 rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.25)] ring-2 ring-white transition-colors duration-300" style={{ background: slot.color }} />
            <span className="w-[38px] text-[9.5px] font-semibold tracking-wide text-[#77777d]">{slot.label}</span>
          </div>
        ))}
        <p className="pointer-events-none absolute top-2.5 left-3 text-[10px] font-semibold text-[#77777d]">{previewing ? "Trying on" : "Wearing"}</p>
      </div>

      <div className={`border-t border-black/[0.07] px-4 py-2 transition-colors ${previewing ? "bg-[#fff1d6]" : ""}`}>
        <p className="truncate text-[13px] font-semibold text-[#4a4a50]">{shown.name}</p>
        <p className="text-[11px] font-medium text-[#b56a00] tabular-nums">{bonusText(OUTFIT_BONUS[shown.id])}</p>
      </div>
      <footer className="grid grid-cols-2 border-t border-black/[0.07] text-[11px] text-[#5a5a60]">
        <div className="flex items-center gap-2 px-4 py-2">
          <MenuIcon name={time} className="h-4 w-4 shrink-0 text-[var(--menu-strong,#f29100)]" />
          <span className="truncate font-semibold">{live ? "Live" : preset.label}</span>
        </div>
        <div className="flex items-center gap-2 border-l border-black/[0.07] px-4 py-2">
          <MenuIcon name="music" className="h-4 w-4 shrink-0 text-[var(--menu-strong,#f29100)]" />
          <span className="truncate font-semibold">{playing && channel ? (song?.title ?? channel.name) : "Nothing on"}</span>
        </div>
      </footer>
    </section>
  );
}
