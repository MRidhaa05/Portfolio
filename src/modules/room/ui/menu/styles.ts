/**
 * Shared class names for the floating system-menu look: pearl-white glassy panels,
 * grey text, and an amber highlight on whatever is selected. While music plays, the menu
 * sets the `--menu-*` colours and the highlight follows the song.
 */
export const saoPanel =
  "rounded-[6px] bg-linear-to-b from-white/[0.97] to-[#e9e9ee]/[0.95] shadow-[0_8px_28px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-black/[0.08] backdrop-blur-md";

/** Round main-menu button, idle and selected. */
export const saoRound =
  "grid h-[54px] w-[54px] place-items-center rounded-full bg-linear-to-b from-white to-[#d9d9de] text-[#6e6e75] shadow-[0_3px_10px_rgba(0,0,0,0.3),inset_0_1px_0_#fff,inset_0_-2px_4px_rgba(0,0,0,0.08)] ring-1 ring-black/10 transition-[transform,color,box-shadow] duration-150 hover:scale-[1.06] hover:text-[var(--menu-strong,#f29100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--menu-light,#ffb13d)]";
export const saoRoundActive =
  "from-[var(--menu-light,#ffc964)]! to-[var(--menu-strong,#f08c00)]! text-white! shadow-[0_0_0_3px_color-mix(in_srgb,var(--menu-light,#ffbe50)_35%,transparent),0_0_18px_var(--menu-light,rgba(255,160,30,0.7)),0_3px_10px_rgba(0,0,0,0.3)]! ring-[var(--menu-strong,#e08300)]!";

/** A row in a sub-menu, idle and selected/hovered. */
export const saoRow =
  "group flex h-[46px] w-full items-center gap-3 rounded-[4px] bg-linear-to-b from-white to-[#ececf0] px-3 text-left text-[13.5px] text-[#55555b] shadow-[0_1px_3px_rgba(0,0,0,0.18),inset_0_1px_0_#fff] ring-1 ring-black/[0.06] transition-colors duration-100 hover:from-[var(--menu-light,#ffc964)] hover:to-[var(--menu-strong,#f29100)] hover:text-white focus-visible:from-[var(--menu-light,#ffc964)] focus-visible:to-[var(--menu-strong,#f29100)] focus-visible:text-white focus-visible:outline-none";
export const saoRowActive = "from-[var(--menu-soft,#ffd88e)]! to-[var(--menu-soft-end,#ffae3d)]! text-[var(--menu-ink,#4a2f00)]!";

/** Small count on a round button (rewards or stat points waiting). */
export const saoBadge =
  "absolute -top-1 -right-1 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-[#2aa9f5] px-1 text-[10.5px] font-bold text-white tabular-nums shadow-[0_0_10px_rgba(60,180,255,0.9)] ring-2 ring-white";

/**
 * The other look: dark, glowing blue "system" windows, for quests and for messages
 * that pop up by themselves.
 */
export const sysWindow =
  "sys-window relative rounded-[3px] border border-[#6fd0ff]/60 bg-[linear-gradient(160deg,rgba(9,30,58,0.94),rgba(4,13,30,0.95))] text-[#dff3ff] shadow-[0_0_0_1px_rgba(10,40,80,0.9),0_0_26px_rgba(50,160,255,0.45),inset_0_0_34px_rgba(60,160,255,0.16)] backdrop-blur-md";
export const sysHeading =
  "inline-flex items-center gap-2 border border-[#8fdcff]/70 bg-[#0d3a66]/50 px-3.5 py-1 text-[12px] font-bold tracking-[0.26em] text-white uppercase shadow-[0_0_14px_rgba(80,190,255,0.45)] [text-shadow:0_0_10px_rgba(130,215,255,0.9)]";
export const sysButton =
  "border border-[#7fd6ff]/60 bg-[#0f4676]/55 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#e6f7ff] transition-colors hover:bg-[#1c7fc4]/80 focus-visible:bg-[#1c7fc4]/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white";
export const sysButtonOn = "border-white/80! bg-[#2aa9f5]! text-[#03172a]! shadow-[0_0_14px_rgba(80,190,255,0.8)] hover:bg-[#6cc9ff]!";
