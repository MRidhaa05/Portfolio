import type { Vec3 } from "@/shared/three";

/** The four times of day you can set from the system menu (or let your clock pick). */
export type TimeOfDay = "morning" | "afternoon" | "sunset" | "night";

/**
 * Everything that changes with the time of day. The room blends smoothly from one
 * preset to the next (see `lib/ambience.ts`), so every field must be a number,
 * a colour or a position.
 */
export interface TimePreset {
  label: string;
  /** Clock shown in the menu. */
  clock: string;
  /** Sun (or moon at night): where it shines from, its colour and strength. It casts the window's light patch. */
  sun: { position: Vec3; color: string; intensity: number };
  /** Sky / ground fill. */
  hemi: { sky: string; ground: string; intensity: number };
  /** Interior key light so the room isn't dark away from the window. */
  key: { color: string; intensity: number };
  /** Reflections from the soft light-formers. */
  environment: number;
  /** Colour around the room in the overview (and its fog). */
  background: string;
  /** Lamps (floor lamp, bedside lamp) and the ceiling lights: only on at night. 0 = off, 1 = fully on. */
  lamps: number;
  ceiling: number;
  /** The monitor's glow on the desk, which starts to show at sunset. */
  screen: number;
  /** How much the ceiling lights itself (it's lit from below by nothing else). */
  ceilingGlow: number;
  /** What you see through the window. */
  sky: {
    top: string;
    horizon: string;
    /** The distant skyline's colour. */
    city: string;
    /** Sun / moon disc colour and size (radians). */
    disc: string;
    discSize: number;
    stars: number;
    /** Lit windows in the skyline. */
    cityLights: number;
  };
}

export const TIME_OF_DAY: Record<TimeOfDay, TimePreset> = {
  morning: {
    label: "Morning",
    clock: "07:30",
    sun: { position: [8.5, 4.2, -13], color: "#ffe1bd", intensity: 2.7 },
    hemi: { sky: "#eef3fb", ground: "#c8bba8", intensity: 1.05 },
    key: { color: "#f4f7ff", intensity: 0.85 },
    environment: 0.9,
    background: "#e6e5e3",
    lamps: 0,
    ceiling: 0,
    screen: 0,
    ceilingGlow: 0.6,
    sky: { top: "#86b9e6", horizon: "#fbe2c6", city: "#a7a9b8", disc: "#fff2d6", discSize: 0.05, stars: 0, cityLights: 0 },
  },
  afternoon: {
    label: "Afternoon",
    clock: "14:00",
    sun: { position: [5.5, 5.2, -13], color: "#fff4e2", intensity: 3.2 },
    hemi: { sky: "#fdfbf7", ground: "#cbbfae", intensity: 1.25 },
    key: { color: "#ffffff", intensity: 1.1 },
    environment: 1,
    background: "#ece7df",
    lamps: 0,
    ceiling: 0,
    screen: 0,
    ceilingGlow: 0.7,
    sky: { top: "#4f93dc", horizon: "#cfe5f6", city: "#9aa6b5", disc: "#fffaf0", discSize: 0.045, stars: 0, cityLights: 0 },
  },
  sunset: {
    label: "Sunset",
    clock: "18:45",
    sun: { position: [4.2, 2.4, -13], color: "#ff9450", intensity: 3 },
    hemi: { sky: "#f3c9b0", ground: "#7d6459", intensity: 0.72 },
    key: { color: "#ffcfae", intensity: 0.42 },
    environment: 0.6,
    background: "#d9c2b5",
    lamps: 0,
    ceiling: 0,
    screen: 0.55,
    ceilingGlow: 0.35,
    sky: { top: "#35407e", horizon: "#ff8f4d", city: "#3a2b3a", disc: "#ffd27a", discSize: 0.07, stars: 0.15, cityLights: 0.45 },
  },
  night: {
    label: "Night",
    clock: "22:30",
    sun: { position: [1.8, 6.5, -13], color: "#a9bcff", intensity: 0.6 },
    hemi: { sky: "#2c3554", ground: "#121420", intensity: 0.35 },
    key: { color: "#8c9fd6", intensity: 0.14 },
    environment: 0.22,
    background: "#161923",
    lamps: 1,
    ceiling: 1,
    screen: 1,
    ceilingGlow: 0.12,
    sky: { top: "#03050c", horizon: "#172140", city: "#0b0d16", disc: "#e9eeff", discSize: 0.035, stars: 1, cityLights: 1 },
  },
};

export const TIMES_OF_DAY: TimeOfDay[] = ["morning", "afternoon", "sunset", "night"];

/** Which preset matches a real clock hour (for "Live — match my clock"). */
export function timeForHour(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 19.5) return "sunset";
  return "night";
}
