/** Who sits across the board, and how strong he plays. Edit freely. */
export const OPPONENT = {
  name: "Mridhaa",
  about: "London System with White, Caro-Kann with Black.",
} as const;

/**
 * `depth` = how many half-moves he looks ahead, `time` = the most he thinks (ms),
 * `margin` = how far from the best move he may stray (hundredths of a pawn), and
 * `pause` = the least time he takes over a move (ms), so he never snaps one out.
 */
export const LEVELS = [
  { id: "casual", name: "Casual", detail: "Chatting while he plays", depth: 2, time: 400, margin: 90, pause: [900, 2000] },
  { id: "club", name: "Club", detail: "Paying attention", depth: 4, time: 900, margin: 22, pause: [1100, 2600] },
  { id: "serious", name: "Serious", detail: "Playing to win", depth: 40, time: 1600, margin: 0, pause: [1400, 3000] },
] as const;
export type LevelId = (typeof LEVELS)[number]["id"];

/** Clocks: minutes each and seconds added per move. */
export const CLOCKS = [
  { id: "off", name: "No clock", minutes: 0, bonus: 0 },
  { id: "5+3", name: "5 min + 3 s", minutes: 5, bonus: 3 },
  { id: "10+5", name: "10 min + 5 s", minutes: 10, bonus: 5 },
  { id: "15+10", name: "15 min + 10 s", minutes: 15, bonus: 10 },
] as const;
export type ClockId = (typeof CLOCKS)[number]["id"];
