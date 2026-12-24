/**
 * The bookshelf. The top shelf fills itself from the portfolio content (a book about you and
 * one per project: see modules/portfolio/content/profile.ts). The two shelves below are your
 * favourites: edit these lists. The first in each list stands with its cover facing the room.
 */
export interface Favourite {
  title: string;
  /** Author, or the studio / mangaka for an anime. */
  by?: string;
  /** Why it's a favourite. */
  why: string;
  /** Cover picture under `public/`, e.g. "/favourites/my-book.jpg" (see the README there). */
  cover?: string;
  /** True until it's a real one: its book says so. */
  placeholder?: boolean;
}

/** The brass plates on the shelf edges, top to bottom. */
export const SHELF_LABELS = ["About me & my projects", "Favourite books", "Favourite anime"] as const;

const example = (title: string, by: string, what: string): Favourite => ({ title, by, why: `Replace this with a few lines on why you love this ${what}.`, placeholder: true });

export const FAVOURITE_BOOKS: Favourite[] = [
  example("Favourite book one", "Author", "book"),
  example("Favourite book two", "Author", "book"),
  example("Favourite book three", "Author", "book"),
  example("Favourite book four", "Author", "book"),
];

export const FAVOURITE_ANIME: Favourite[] = [
  example("Favourite anime one", "Studio", "anime"),
  example("Favourite anime two", "Studio", "anime"),
  example("Favourite anime three", "Studio", "anime"),
  example("Favourite anime four", "Studio", "anime"),
  example("Favourite anime five", "Studio", "anime"),
];
