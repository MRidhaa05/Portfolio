/** Line icons for the system menu (24 × 24, drawn in the current text colour). */
const PATHS = {
  portfolio: "M4 7h16v12H4zM9 7V5h6v2M4 12h16",
  equipment: "M8 4l4 2 4-2 5 4-3 3-2-1.5V20H8v-9.5L6 11 3 8z",
  cat: "M5 10V4l4 3h6l4-3v6a7.5 7.5 0 01-14 0zM9.5 11v.1M14.5 11v.1M11 14h2l-1 1zM2 12.5l3.5.5M2 16l4-1M22 12.5l-3.5.5M22 16l-4-1",
  mat: "M6 4h12v16H6zM9 17v-6c0-2 1.500-3 3-4.500 1.500 1.500 3 2.500 3 4.500v6zM8 20v2M12 20v2M16 20v2M8 4V2M12 4V2M16 4V2",
  time: "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z",
  travel: "M12 21s-6-5.7-6-11a6 6 0 1112 0c0 5.3-6 11-6 11zM12 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z",
  music: "M9 18V6l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z",
  settings:
    "M12 9a3 3 0 100 6 3 3 0 000-6zM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7 7 0 01-1.7 1l-.3 2h-4l-.3-2a7 7 0 01-1.7-1l-1.9.7-2-3.4 1.6-1.2a7 7 0 010-3L3.2 9.3l2-3.4 1.9.7a7 7 0 011.7-1l.3-2h4l.3 2a7 7 0 011.7 1l1.9-.7 2 3.4-1.6 1.2a7 7 0 010 3z",
  morning: "M3 18h18M6 18a6 6 0 0112 0M12 6v3M5 10l1.8 1.5M19 10l-1.8 1.5M8 21h8",
  afternoon: "M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 7a5 5 0 100 10 5 5 0 000-10z",
  sunset: "M3 16h18M7 16a5 5 0 0110 0M12 4v4M9.5 6.5L12 9l2.5-2.5M6 20h12",
  night: "M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z",
  live: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z",
  quest: "M6 3h12v18l-6-3-6 3zM12 7v5M12 14.6v.1",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3",
  plus: "M12 6v12M6 12h12",
  monitor: "M3 5h18v11H3zM8 20h8M12 16v4",
  folder: "M3 6h6l2 2h10v11H3z",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  user: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0",
  hanger: "M12 7a2 2 0 112-2M12 7v1.5L21 15v2H3v-2l9-6.5",
  walk: "M13 4a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM10 21l2-6 3 3v3M9 12l2-4 4 2 2 3M11 8l-3 1-1 3",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z",
  sound: "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11",
  mute: "M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6",
  logout: "M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10",
  note: "M9 18V6l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z",
  pin: "M12 21s-6-5.7-6-11a6 6 0 1112 0c0 5.3-6 11-6 11z",
  check: "M5 12.5l4.5 4.5L19 7",
  close: "M6 6l12 12M18 6L6 18",
  ring: "M12 5a7 7 0 100 14 7 7 0 000-14z",
  swipe: "M9 4v12M15 4v12M6 13l3 3 3-3M12 13l3 3 3-3M6 20h12",
} as const;

export type IconName = keyof typeof PATHS;

export function MenuIcon({ name, className = "h-5 w-5", strokeWidth = 1.9 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
