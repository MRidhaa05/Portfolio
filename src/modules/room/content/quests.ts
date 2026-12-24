import type { QuestDef, StatBonus, TitleDef } from "../lib/progress";

/**
 * The quests in the system menu. Edit freely: `event` is what counts towards it (see
 * QuestEvent in lib/progress.ts), `goal` how many. Daily quests start again at midnight;
 * side quests are done once.
 */
export const QUESTS: QuestDef[] = [
  // --- Daily -------------------------------------------------------------------------
  { id: "bed", kind: "daily", title: "Make your bed", detail: "Straighten the duvet, then tuck in all four corners.", event: "make-bed", goal: 1, xp: 30, go: { to: "bed" } },
  { id: "deadlift", kind: "daily", title: "Deadlifts", detail: "Any number of sets: every rep today counts.", event: "deadlift-rep", goal: 10, unit: "reps", xp: 50, go: { to: "item", id: "deadlift" } },
  { id: "dumbbells", kind: "daily", title: "Dumbbell work", detail: "Any exercise, any weight.", event: "dumbbell-rep", goal: 15, unit: "reps", xp: 40, go: { to: "item", id: "dumbbells" } },
  { id: "walk", kind: "daily", title: "Stretch your legs", detail: "Walk or run around the room.", event: "walk", goal: 100, unit: "m", xp: 30, go: { to: "walk" } },
  { id: "chess", kind: "daily", title: "Train your mind", detail: "Make moves against me on the chess board.", event: "chess-move", goal: 5, unit: "moves", xp: 30, go: { to: "item", id: "chess" } },
  // --- Side --------------------------------------------------------------------------
  { id: "portfolio", kind: "side", title: "See the work", detail: "Open my portfolio from the computer or the menu.", event: "portfolio", goal: 1, xp: 60, go: { to: "item", id: "desk" } },
  { id: "project", kind: "side", title: "Read up", detail: "Open a project book on the bookshelf.", event: "open-project", goal: 1, xp: 50, go: { to: "item", id: "bookshelf" } },
  { id: "tour", kind: "side", title: "Know the room", detail: "Visit six different spots.", event: "visit", goal: 6, unique: true, unit: "spots", xp: 80, unlocks: "explorer" },
  { id: "outfits", kind: "side", title: "New look", detail: "Wear four different outfits.", event: "wear", goal: 4, unique: true, unit: "outfits", xp: 50, unlocks: "stylist", go: { to: "item", id: "wardrobe" } },
  { id: "daynight", kind: "side", title: "Around the clock", detail: "See the room at all four times of day.", event: "time", goal: 4, unique: true, unit: "times", xp: 50, unlocks: "night-owl" },
  { id: "music", kind: "side", title: "Set the mood", detail: "Put something on the music TV.", event: "music", goal: 1, xp: 30, go: { to: "item", id: "music-tv" } },
  { id: "cat", kind: "side", title: "Make a friend", detail: "Pet the cat three times (from the room overview).", event: "pet-cat", goal: 3, unit: "pets", xp: 40, unlocks: "cat-friend", go: { to: "overview" } },
  { id: "one-set", kind: "side", title: "Break your limit", detail: "Eight deadlifts in a single set. Strength helps.", event: "deadlift-set", goal: 8, best: true, unit: "reps", xp: 150, unlocks: "limit-breaker", go: { to: "item", id: "deadlift" } },
  { id: "chess-rules", kind: "side", title: "Know the rules", detail: "Finish four chess lessons at the board.", event: "chess-lesson", goal: 4, unique: true, unit: "lessons", xp: 60, go: { to: "item", id: "chess" } },
  { id: "chess-game", kind: "side", title: "Good game", detail: "Play one game of chess against me to the end.", event: "chess-game", goal: 1, xp: 80, unlocks: "challenger", go: { to: "item", id: "chess" } },
  { id: "chess-win", kind: "side", title: "Checkmate", detail: "Beat me at chess. Any strength counts.", event: "chess-win", goal: 1, xp: 200, unlocks: "grandmaster", go: { to: "item", id: "chess" } },
  { id: "hundred", kind: "side", title: "One hundred reps", detail: "Deadlifts and dumbbells, all added up.", event: "any-rep", goal: 100, unit: "reps", xp: 250, unlocks: "iron-body", go: { to: "item", id: "dumbbells" } },
];

/** For finishing every daily quest on the same day. */
export const DAILY_BONUS = { xp: 100, points: 3 } as const;

/** Titles you can wear under your name. Each one adds to your stats while it's on. */
export const TITLES: TitleDef[] = [
  { id: "newcomer", name: "Newcomer", how: "Yours from the start", bonus: {} },
  { id: "explorer", name: "Explorer", how: "Side quest: Know the room", bonus: { sen: 2 } },
  { id: "stylist", name: "Sharp Dresser", how: "Side quest: New look", bonus: { int: 2 } },
  { id: "night-owl", name: "Night Owl", how: "Side quest: Around the clock", bonus: { sen: 1, int: 1 } },
  { id: "cat-friend", name: "Friend of the Cat", how: "Side quest: Make a friend", bonus: { agi: 2 } },
  { id: "disciplined", name: "The Disciplined", how: "Finish every daily quest 3 days in a row", bonus: { vit: 3 }, streak: 3 },
  { id: "challenger", name: "Challenger", how: "Side quest: Good game", bonus: { int: 1, sen: 1 } },
  { id: "grandmaster", name: "Grandmaster", how: "Side quest: Checkmate", bonus: { int: 4 } },
  { id: "limit-breaker", name: "Limit Breaker", how: "Side quest: Break your limit", bonus: { str: 4 } },
  { id: "iron-body", name: "Iron Body", how: "Side quest: One hundred reps", bonus: { str: 3, vit: 3 } },
];

/** What wearing each outfit adds (ids from the avatar module's outfits). */
export const OUTFIT_BONUS: Record<string, StatBonus> = {
  original: { agi: 1, vit: 1 },
  white: { int: 2 },
  bone: { sen: 1, int: 1 },
  navy: { int: 3 },
  forest: { sen: 3 },
  burgundy: { sen: 1, agi: 2 },
  grey: { str: 3 },
  sky: { agi: 3 },
  home: { vit: 2 },
  // Your own mix from the wardrobe.
  custom: { int: 1, agi: 1, sen: 1 },
};
