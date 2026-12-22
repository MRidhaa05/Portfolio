import type { AssetDefinition } from "../../model/types";
import { Bookshelf, SHELF } from "./ui/Bookshelf";

export const bookshelfAsset: AssetDefinition = {
  name: "Bookshelf",
  category: "furniture",
  description: "Open walnut bookshelf; the room puts your projects on it as books.",
  size: [SHELF.width, SHELF.height, SHELF.depth],
  viewpoint: { camera: [0, 1.15, 1.45], target: [0, 0.95, 0] },
  hint: "My projects — click a book",
  action: "Look at my projects",
  Component: Bookshelf,
};

export { SHELF };
