import type { NoteEntry } from "../content/notebook";
import { isDone, type Progress, type QuestDef } from "./progress";

export interface TodoItem {
  title: string;
  detail: string;
  done: boolean;
  /** How far, e.g. "4/10 reps"; empty for things you do once. */
  count: string;
}

export type NotebookPage =
  | { kind: "intro"; title: string; lines: string[]; done: number; total: number }
  | { kind: "todo"; title: string; items: TodoItem[] }
  | { kind: "note"; date: string; title: string; body: string }
  | ({ kind: "credits" } & CreditsNote)
  | { kind: "blank" };

/** The page that links to the credits. */
export interface CreditsNote {
  title: string;
  lines: string[];
  link: string;
  href: string;
}

/** Where its link is written, as fractions of the page's height from the top. */
export const CREDITS_LINK = { from: 0.6, to: 0.72 } as const;

/** To-dos that fit on one page. */
const PER_PAGE = 6;

const todo = (p: Pick<Progress, "counts">, q: QuestDef): TodoItem => {
  const count = p.counts[q.id] ?? 0;
  return {
    title: q.title,
    detail: q.detail,
    done: isDone(p as Progress, q),
    count: q.goal > 1 ? `${Math.floor(count)}/${q.goal}${q.unit ? ` ${q.unit}` : ""}` : "",
  };
};

/** Every page of the notebook, in order; always an even number (two to a spread). */
export function buildPages(p: Pick<Progress, "counts">, quests: QuestDef[], title: string, intro: string[], notes: NoteEntry[], credits: CreditsNote): NotebookPage[] {
  const pages: NotebookPage[] = [
    { kind: "intro", title, lines: intro, done: quests.filter((q) => isDone(p as Progress, q)).length, total: quests.length },
  ];
  const list = (heading: string, kind: QuestDef["kind"]) => {
    const items = quests.filter((q) => q.kind === kind).map((q) => todo(p, q));
    for (let i = 0; i < items.length; i += PER_PAGE) {
      pages.push({ kind: "todo", title: i ? `${heading} (more)` : heading, items: items.slice(i, i + PER_PAGE) });
    }
  };
  list("Today", "daily");
  list("Any time", "side");
  for (const note of notes) pages.push({ kind: "note", ...note });
  pages.push({ kind: "credits", ...credits });
  if (pages.length % 2) pages.push({ kind: "blank" });
  return pages;
}

/** A page as plain text, for screen readers. */
export function pageText(page: NotebookPage | undefined): string {
  switch (page?.kind) {
    case "intro":
      return `${page.title}. ${page.lines.join(" ")} ${page.done} of ${page.total} done.`;
    case "todo":
      return `${page.title}. ${page.items.map((i) => `${i.title}: ${i.detail} ${i.done ? "Done." : i.count || "To do."}`).join(" ")}`;
    case "note":
      return `${page.date}. ${page.title}. ${page.body}`;
    case "credits":
      return `${page.title}. ${page.lines.join(" ")}`;
    default:
      return "";
  }
}
