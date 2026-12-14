"use client";

import { MUSIC, useMusicStore } from "@/modules/music";
import { OUTFITS, useOutfitStore } from "@/modules/avatar";
import { siteConfig } from "@/shared/config";
import { TIME_OF_DAY } from "../../config/timeOfDay";
import { PLAYER_CARD } from "../../content/menu";
import { useEnvironmentStore } from "../../model/environment.store";
import { MenuIcon } from "./MenuIcon";
import { saoPanel } from "./styles";

/** Default colours of your VRoid model's clothes (used when an outfit keeps a piece's own colour). */
const BASE = { top: "#1c1c1e", bottom: "#1d1d21", shoes: "#f1f1f1" };

/**
 * The player card on the left of the menu: name, level, HP, your avatar's
 * equipment (dyed in the current outfit's colours), the time and what's playing.
 */
export function StatusPanel() {
  const outfitId = useOutfitStore((s) => s.outfitId);
  const time = useEnvironmentStore((s) => s.time);
  const live = useEnvironmentStore((s) => s.live);
  const channelId = useMusicStore((s) => s.channelId);
  const playing = useMusicStore((s) => s.playing);
  const outfit = OUTFITS.find((o) => o.id === outfitId) ?? OUTFITS[0];
  const top = outfit.top ?? BASE.top;
  const bottom = outfit.bottom ?? BASE.bottom;
  const shoes = outfit.shoes ?? BASE.shoes;
  const preset = TIME_OF_DAY[time];
  const channel = MUSIC.find((c) => c.id === channelId);
  const hp = PLAYER_CARD.hp;

  const slots = [
    { y: 84, label: "Top", value: outfit.name.split(" · ")[0], color: top },
    { y: 152, label: "Bottom", value: outfit.bottom ? "Dyed trousers" : "Black trousers", color: bottom },
    { y: 201, label: "Shoes", value: outfit.shoes ? "Dyed trainers" : "White trainers", color: shoes },
  ];

  return (
    <section aria-label="Player status" className={`${saoPanel} sao-slide-left w-[292px] overflow-hidden`}>
      <header className="border-b border-black/[0.07] px-4 pt-3 pb-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="truncate text-[15px] font-semibold tracking-wide text-[#3d3d42]">{siteConfig.name}</h2>
          <span className="shrink-0 text-[11px] font-semibold tracking-widest text-[#8a8a91]">LV. {PLAYER_CARD.level}</span>
        </div>
        <p className="truncate text-[11px] text-[#8a8a91]">{siteConfig.role}</p>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-[10px] font-bold tracking-widest text-[#6d6d74]">HP</span>
          <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-black/10 ring-1 ring-black/5">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-linear-to-b from-[#9ef07a] to-[#3fb83a] shadow-[0_0_6px_rgba(90,220,80,0.6)]"
              style={{ width: `${(hp.current / hp.max) * 100}%` }}
            />
          </div>
          <span className="text-[10px] font-semibold text-[#6d6d74] tabular-nums">
            {hp.current}/{hp.max}
          </span>
        </div>
      </header>

      {/* Equipment figure with slot call-outs */}
      <div className="relative h-[222px] px-3">
        <svg viewBox="0 0 270 222" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <radialGradient id="sao-floor" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffb13d" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#ffb13d" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="72" cy="206" rx="46" ry="9" fill="url(#sao-floor)" />
          <g transform="translate(12 0)">
            {/* arms */}
            <path d="M27 76 L19 122" stroke="#d8cfc8" strokeWidth="9" strokeLinecap="round" />
            <path d="M93 76 L101 122" stroke="#d8cfc8" strokeWidth="9" strokeLinecap="round" />
            {/* neck + head */}
            <rect x="53" y="38" width="14" height="14" rx="4" fill="#e3d8d0" />
            <circle cx="60" cy="27" r="15" fill="#e8ddd5" />
            <path d="M45 25 C45 10 75 8 76 24 C70 17 56 16 45 25Z" fill="#2b2a2e" />
            {/* trousers */}
            <path d="M40 116 L80 116 L78 196 L64 196 L60 138 L56 196 L42 196 Z" fill={bottom} stroke="rgba(0,0,0,0.18)" strokeWidth="1" />
            {/* tee */}
            <path d="M38 50 L60 46 L82 50 L99 72 L89 81 L82 73 L82 120 L38 120 L38 73 L31 81 L21 72 Z" fill={top} stroke="rgba(0,0,0,0.18)" strokeWidth="1" />
            {/* shoes */}
            <ellipse cx="49" cy="200" rx="10" ry="5" fill={shoes} stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
            <ellipse cx="71" cy="200" rx="10" ry="5" fill={shoes} stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
          </g>
          {/* call-out lines */}
          {slots.map((slot, i) => (
            <g key={slot.label} stroke="#ff9f1c" strokeWidth="1.2" fill="none">
              <circle cx={i === 2 ? 92 : 84} cy={slot.y} r="3" fill="#fff" />
              <path d={`M${(i === 2 ? 92 : 84) + 3} ${slot.y} H150`} strokeDasharray="0" opacity="0.9" />
            </g>
          ))}
        </svg>
        {slots.map((slot) => (
          <div key={slot.label} className="absolute left-[150px] flex -translate-y-1/2 items-center gap-2" style={{ top: slot.y }}>
            <span className="h-4 w-4 shrink-0 rounded-full ring-2 ring-white shadow-[0_0_0_1px_rgba(0,0,0,0.2)]" style={{ background: slot.color }} />
            <div className="leading-tight">
              <p className="text-[9.5px] font-semibold tracking-widest text-[#9a9aa1] uppercase">{slot.label}</p>
              <p className="max-w-[96px] truncate text-[12px] font-medium text-[#4a4a50]">{slot.value}</p>
            </div>
          </div>
        ))}
      </div>

      <footer className="grid grid-cols-2 border-t border-black/[0.07] text-[11px] text-[#5a5a60]">
        <div className="flex items-center gap-2 px-4 py-2.5">
          <MenuIcon name={time} className="h-4 w-4 text-[#f29100]" />
          <span>
            <span className="font-semibold">{preset.label}</span>
            <span className="block text-[10px] text-[#9a9aa1]">{live ? "Live · your clock" : preset.clock}</span>
          </span>
        </div>
        <div className="flex items-center gap-2 border-l border-black/[0.07] px-4 py-2.5">
          <MenuIcon name="music" className="h-4 w-4 text-[#f29100]" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{playing && channel ? channel.name : "Nothing on"}</span>
            <span className="block text-[10px] text-[#9a9aa1]">{playing ? "Now playing" : "Music"}</span>
          </span>
        </div>
      </footer>
    </section>
  );
}
