/**
 * Shared class names for the floating system-menu look: pearl-white glassy panels,
 * grey text, and an amber highlight on whatever is selected.
 */
export const saoPanel =
  "rounded-[6px] bg-linear-to-b from-white/[0.97] to-[#e9e9ee]/[0.95] shadow-[0_8px_28px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-black/[0.08] backdrop-blur-md";

/** Round main-menu button, idle and selected. */
export const saoRound =
  "grid h-[54px] w-[54px] place-items-center rounded-full bg-linear-to-b from-white to-[#d9d9de] text-[#6e6e75] shadow-[0_3px_10px_rgba(0,0,0,0.3),inset_0_1px_0_#fff,inset_0_-2px_4px_rgba(0,0,0,0.08)] ring-1 ring-black/10 transition-[transform,color,box-shadow] duration-150 hover:scale-[1.06] hover:text-[#f29100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb13d]";
export const saoRoundActive =
  "from-[#ffc964]! to-[#f08c00]! text-white! shadow-[0_0_0_3px_rgba(255,190,80,0.35),0_0_18px_rgba(255,160,30,0.7),0_3px_10px_rgba(0,0,0,0.3)]! ring-[#e08300]!";

/** A row in a sub-menu, idle and selected/hovered. */
export const saoRow =
  "group flex h-[46px] w-full items-center gap-3 rounded-[4px] bg-linear-to-b from-white to-[#ececf0] px-3 text-left text-[13.5px] text-[#55555b] shadow-[0_1px_3px_rgba(0,0,0,0.18),inset_0_1px_0_#fff] ring-1 ring-black/[0.06] transition-colors duration-100 hover:from-[#ffc964] hover:to-[#f29100] hover:text-white focus-visible:from-[#ffc964] focus-visible:to-[#f29100] focus-visible:text-white focus-visible:outline-none";
export const saoRowActive = "from-[#ffd88e]! to-[#ffae3d]! text-[#4a2f00]!";
