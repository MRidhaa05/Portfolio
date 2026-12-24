import { about, contactLinks, projects, skills } from "@/modules/portfolio";
import { siteConfig } from "@/shared/config";
import { FAVOURITE_ANIME, FAVOURITE_BOOKS } from "../../content/bookshelf";
import { buildShelves, type ShelfBook } from "../../lib/shelfBooks";
import { useProgressStore } from "../../model/progress.store";
import { useShelfStore } from "../../model/shelf.store";

/** The bookshelf's id in the room layout. */
export const SHELF_ID = "bookshelf";

export const shelves = buildShelves({ name: siteConfig.name, about, skills, contactLinks, projects, books: FAVOURITE_BOOKS, anime: FAVOURITE_ANIME });

/** Takes a book off the shelf (and counts it, if it's a project). */
export function openShelfBook(book: ShelfBook) {
  useShelfStore.getState().open(book.id);
  if (book.kind === "project") useProgressStore.getState().record("open-project");
}
