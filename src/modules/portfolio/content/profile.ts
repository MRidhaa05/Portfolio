/**
 * Portfolio content — edit this file, not the components.
 * Keeping content separate from UI means you can redesign the page
 * without touching your data (and later move it to a CMS or MDX).
 */
export interface Project {
  title: string;
  summary: string;
  tech: string[];
  /** Live site, if any. */
  url?: string;
  /** Source code, if public. */
  repo?: string;
}

export interface ContactLink {
  label: string;
  href: string;
}

export const about = {
  headline: "I build things for the web.",
  intro:
    "Replace this with a short introduction: who you are, what you enjoy building, and what kind of role or work you're looking for.",
};

export const skills: string[] = ["TypeScript", "React", "Next.js", "Node.js", "Three.js", "Tailwind CSS"];

export const projects: Project[] = [
  {
    title: "3D Room Portfolio",
    summary: "This site — an explorable 3D room built with Next.js and React Three Fiber, with procedurally modelled assets.",
    tech: ["Next.js", "React Three Fiber", "TypeScript"],
  },
  {
    title: "Project two",
    summary: "One or two sentences on the problem, what you built and the result.",
    tech: ["React", "Node.js"],
  },
  {
    title: "Project three",
    summary: "One or two sentences on the problem, what you built and the result.",
    tech: ["TypeScript"],
  },
];

export const contactLinks: ContactLink[] = [
  { label: "GitHub", href: "https://github.com/" },
  { label: "LinkedIn", href: "https://www.linkedin.com/" },
];
