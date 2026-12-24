/**
 * Portfolio content — edit this file, not the components.
 * Keeping content separate from UI means you can redesign the page
 * without touching your data (and later move it to a CMS or MDX).
 */
export interface Project {
  title: string;
  summary: string;
  tech: string[];
  /** What you did on it, e.g. "Front-end developer". */
  role?: string;
  /** When, e.g. "2026" or "Mar – Aug 2026". */
  period?: string;
  /** The longer story, a page each in its book on the bookshelf. */
  story?: Chapter[];
  /** Pictures of how it looks, two to a page in its book. Files go in `public/projects/`. */
  gallery?: Picture[];
  /** True until the real details are in: its book says so. */
  placeholder?: boolean;
  /** Live site, if any. */
  url?: string;
  /** Source code, if public. */
  repo?: string;
}

export interface Chapter {
  heading: string;
  text: string;
}

export interface Picture {
  /** Path under `public/`, e.g. "/projects/shop/checkout.jpg". Without one, the page shows an empty frame. */
  src?: string;
  caption: string;
}

export interface ContactLink {
  label: string;
  href: string;
}

export const about = {
  headline: "I build things for the web.",
  intro:
    "Replace this with a short introduction: who you are, what you enjoy building, and what kind of role or work you're looking for.",
  /** More about you: a page each in the "About me" book on the bookshelf. */
  chapters: [
    { heading: "How I got here", text: "Replace this with your background: where you started, what you studied and what got you into development." },
    { heading: "What I'm doing now", text: "Replace this with your current role, what you're learning and what you want to do next." },
    { heading: "Away from the keyboard", text: "Replace this with the things you enjoy outside work." },
  ] as Chapter[],
  /** Set to false once everything above is really about you. */
  placeholder: true,
};

export const skills: string[] = ["TypeScript", "React", "Next.js", "Node.js", "Three.js", "Tailwind CSS"];

export const projects: Project[] = [
  {
    title: "3D Room Portfolio",
    summary: "This site — an explorable 3D room built with Next.js and React Three Fiber, with procedurally modelled assets.",
    tech: ["Next.js", "React Three Fiber", "TypeScript"],
    story: [
      {
        heading: "The idea",
        text: "A portfolio you can walk around in instead of another scrolling page. You wake up in bed, get up and explore. Sitting down at the computer opens the normal website.",
      },
      {
        heading: "What's in it",
        text: "A chess table where you can play against the computer, a small gym with a deadlift and dumbbell game, a wardrobe that changes the character's outfit, a music wall, a cat, and light that changes from day to night.",
      },
      {
        heading: "How it's made",
        text: "Most of the furniture is built in code rather than downloaded. The character moves with inverse kinematics, so the hands really reach for what they pick up. An automatic test opens the room after every change and measures how much each frame costs to draw.",
      },
    ],
    gallery: [
      { src: "/projects/room/overview.jpg", caption: "The whole room from above" },
      { src: "/projects/room/desk.jpg", caption: "The gaming desk, with this website on the monitor" },
      { src: "/projects/room/chess.jpg", caption: "The chess nook by the window" },
      { src: "/projects/room/gym.jpg", caption: "The gym corner" },
    ],
  },
  {
    title: "Project two",
    summary: "One or two sentences on the problem, what you built and the result.",
    tech: ["React", "Node.js"],
    story: [
      { heading: "The problem", text: "Replace this: who needed it, and what wasn't working before." },
      { heading: "What I built", text: "Replace this: the main parts of the system and what you did yourself." },
      { heading: "How it turned out", text: "Replace this: the result, and what you learned." },
    ],
    gallery: [{ caption: "The main screen" }, { caption: "Another screen" }],
    placeholder: true,
  },
  {
    title: "Project three",
    summary: "One or two sentences on the problem, what you built and the result.",
    tech: ["TypeScript"],
    story: [
      { heading: "The problem", text: "Replace this: who needed it, and what wasn't working before." },
      { heading: "What I built", text: "Replace this: the main parts of the system and what you did yourself." },
      { heading: "How it turned out", text: "Replace this: the result, and what you learned." },
    ],
    gallery: [{ caption: "The main screen" }, { caption: "Another screen" }],
    placeholder: true,
  },
];

export const contactLinks: ContactLink[] = [
  { label: "GitHub", href: "https://github.com/" },
  { label: "LinkedIn", href: "https://www.linkedin.com/" },
];
