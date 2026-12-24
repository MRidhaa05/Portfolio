import type { AssetDefinition } from "../../model/types";
import { SHELF } from "./lib/dimensions";
import { Bookshelf } from "./ui/Bookshelf";

export const bookshelfAsset: AssetDefinition = {
  name: "Bookshelf",
  category: "furniture",
  description: "Walnut bookcase with three open shelves and a cupboard; the room fills it with books you can read.",
  size: [SHELF.width, SHELF.height, SHELF.depth],
  viewpoint: { camera: [0, 1.34, 2.5], target: [0, 1.12, 0.2] },
  hint: "Click a book to read it",
  action: "Read about me, my projects and my favourites",
  Component: Bookshelf,
};

export { SHELF };
export { createBook, type UvRect } from "./lib/book";
