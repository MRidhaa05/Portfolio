/**
 * Your player card in the system menu (the panel on the left). Edit freely —
 * e.g. set `level` to your age or years of coding.
 */
export const PLAYER_CARD = {
  level: 1,
  hp: { current: 100, max: 100 },
};

/** Places you can jump to from the menu's Travel list (ids from `config/layout.ts`). */
export const TRAVEL_SPOTS: { id: string; label: string; hint: string }[] = [
  { id: "desk", label: "Desk", hint: "My desk and computer." },
  { id: "gaming-pc", label: "Gaming PC", hint: "Take a look inside my PC." },
  { id: "chess", label: "Chess nook", hint: "Play me at chess, or learn the rules." },
  { id: "music-tv", label: "Music wall", hint: "What I listen to." },
  { id: "deadlift", label: "Deadlift platform", hint: "Lift the bar — mash Space for every rep." },
  { id: "dumbbells", label: "Dumbbells", hint: "Pick a weight and an exercise." },
  { id: "bookshelf", label: "Bookshelf", hint: "My projects, as books." },
  { id: "wardrobe", label: "Wardrobe", hint: "Open the wardrobe." },
  { id: "bed", label: "Bed", hint: "Where the day starts." },
];
