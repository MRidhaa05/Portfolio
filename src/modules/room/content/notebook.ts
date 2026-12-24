/**
 * The notebook on the desk. Its first pages are the challenges as a to-do list (they come
 * from content/quests.ts and tick themselves off); your own notes follow, one per page,
 * newest last. Write whatever you like.
 */
export const NOTEBOOK_TITLE = "Notebook";

export const NOTEBOOK_INTRO = [
  "Challenges for anyone who walks into my room.",
  "They tick themselves off as you do them. The daily ones start again at midnight.",
  "Each one earns XP. Press M and open Quests to collect it.",
];

/** The last page: a link to /credits, where everyone whose work is in the room is listed. */
export const NOTEBOOK_CREDITS = {
  title: "Thank you",
  lines: ["I didn't make everything in here myself.", "Many of these models were made and shared by other people. Their names, their work and the licences are all on one page."],
  link: "See all the credits",
  href: "/credits",
};

export interface NoteEntry {
  date: string;
  title: string;
  body: string;
}

export const NOTES: NoteEntry[] = [
  {
    date: "1 Dec 2026",
    title: "Day one",
    body: "Started building this room. The plan: a portfolio you can walk around in instead of another scrolling page.",
  },
  {
    date: "4 Dec 2026",
    title: "The avatar",
    body: "Got my own VRoid model in, sitting at the desk. Fixed the feet sinking into the floor.",
  },
  {
    date: "7 Dec 2026",
    title: "Furniture",
    body: "Bed, wardrobe, gym corner, chess nook. The room finally feels like mine.",
  },
  {
    date: "14 Dec 2026",
    title: "Lights",
    body: "Day, sunset and night. The lamps glow after dark and the monitor lights up the wall.",
  },
];
