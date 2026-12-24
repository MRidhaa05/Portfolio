import type { Chapter, ContactLink, Picture, Project } from "@/modules/portfolio";
import type { Favourite } from "../content/bookshelf";

export type BookPage =
  | { kind: "title"; kicker: string; title: string; subtitle?: string; placeholder?: boolean }
  | { kind: "text"; heading: string; text: string }
  | { kind: "list"; heading: string; items: string[]; links: ContactLink[] }
  | { kind: "pictures"; pictures: Picture[] }
  | { kind: "cover"; src?: string; title: string; by?: string }
  | { kind: "blank" };

export type BookKind = "about" | "project" | "book" | "anime";

export interface ShelfBook {
  id: string;
  kind: BookKind;
  title: string;
  /** Under the title on the cover, and at the foot of the spine. */
  by?: string;
  color: string;
  /** Always an even number: two to a spread. */
  pages: BookPage[];
}

export interface ShelfContent {
  name: string;
  about: { headline: string; intro: string; chapters: Chapter[]; placeholder?: boolean };
  skills: string[];
  contactLinks: ContactLink[];
  projects: Project[];
  books: Favourite[];
  anime: Favourite[];
}

const COLORS: Record<BookKind, string[]> = {
  about: ["#23364f"],
  project: ["#7a2f2f", "#2f6150", "#8a5a24", "#54407a", "#2f5b7e", "#3d3d46"],
  book: ["#5b2e3a", "#2e4a42", "#3b3f63", "#7b5a2b", "#5a4638"],
  anime: ["#c2453f", "#2c6fa8", "#d98a2b", "#4a8a5c", "#7a4f9e"],
};

const evened = (pages: BookPage[]): BookPage[] => (pages.length % 2 ? [...pages, { kind: "blank" }] : pages);
const chapters = (list: Chapter[] = []): BookPage[] => list.map((c) => ({ kind: "text", heading: c.heading, text: c.text }));

/** Pictures, two to a page. */
function galleryPages(gallery: Picture[] = []): BookPage[] {
  return Array.from({ length: Math.ceil(gallery.length / 2) }, (_, i) => ({ kind: "pictures", pictures: gallery.slice(i * 2, i * 2 + 2) }));
}

function aboutBook({ name, about, skills, contactLinks }: ShelfContent): ShelfBook {
  return {
    id: "about",
    kind: "about",
    title: "About me",
    by: name,
    color: COLORS.about[0],
    pages: evened([
      { kind: "title", kicker: "The story so far", title: "About me", subtitle: name, placeholder: about.placeholder },
      { kind: "text", heading: about.headline, text: about.intro },
      ...chapters(about.chapters),
      { kind: "list", heading: "What I work with", items: skills, links: [] },
      { kind: "list", heading: "Find me", items: [], links: [...contactLinks, { label: "My portfolio", href: "/portfolio" }] },
    ]),
  };
}

function projectBook(project: Project, i: number): ShelfBook {
  const links = [
    ...(project.url ? [{ label: "Live site", href: project.url }] : []),
    ...(project.repo ? [{ label: "Code", href: project.repo }] : []),
    { label: "All projects", href: "/portfolio#projects" },
  ];
  return {
    id: `project-${i + 1}`,
    kind: "project",
    title: project.title,
    by: project.period,
    color: COLORS.project[i % COLORS.project.length],
    pages: evened([
      { kind: "title", kicker: "Project", title: project.title, subtitle: [project.role, project.period].filter(Boolean).join(" · ") || undefined, placeholder: project.placeholder },
      { kind: "text", heading: "What it's about", text: project.summary },
      ...galleryPages(project.gallery),
      ...chapters(project.story),
      { kind: "list", heading: "Built with", items: project.tech, links },
    ]),
  };
}

const favouriteBook = (kind: "book" | "anime") => (f: Favourite, i: number): ShelfBook => ({
  id: `${kind}-${i + 1}`,
  kind,
  title: f.title,
  by: f.by,
  color: COLORS[kind][i % COLORS[kind].length],
  pages: [
    { kind: "cover", src: f.cover, title: f.title, by: f.by },
    { kind: "title", kicker: kind === "book" ? "Favourite book" : "Favourite anime", title: f.title, subtitle: f.why, placeholder: f.placeholder },
  ],
});

/** Every book you can open, one list per shelf, top to bottom. */
export function buildShelves(content: ShelfContent): ShelfBook[][] {
  return [
    [aboutBook(content), ...content.projects.map(projectBook)],
    content.books.map(favouriteBook("book")),
    content.anime.map(favouriteBook("anime")),
  ];
}
