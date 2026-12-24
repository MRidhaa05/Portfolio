import { useCallback, useEffect, useMemo, useRef } from "react";
import type * as THREE from "three";
import { NOTEBOOK_CREDITS, NOTEBOOK_INTRO, NOTES } from "../../content/notebook";
import { QUESTS } from "../../content/quests";
import { buildPages } from "../../lib/notebookPages";
import { createPageTexture } from "../../lib/paintNotebook";
import { useNotebookStore } from "../../model/notebook.store";
import { useProgressStore } from "../../model/progress.store";

/** The notebook's pages, with the challenges ticked off as far as you've got. */
export function useNotebookPages() {
  const counts = useProgressStore((s) => s.counts);
  return useMemo(() => buildPages({ counts }, QUESTS, "Things to do", NOTEBOOK_INTRO, NOTES, NOTEBOOK_CREDITS), [counts]);
}

/** Page textures by index, painted when first needed and thrown away once the book is put down. */
export function usePageTextures(fallback: THREE.Texture) {
  const pages = useNotebookPages();
  const away = useNotebookStore((s) => s.phase !== "desk");
  const painted = useRef(new Map<number, THREE.Texture>());

  useEffect(() => {
    useNotebookStore.setState({ spreads: Math.ceil(pages.length / 2) });
  }, [pages]);

  useEffect(() => {
    const textures = painted.current;
    return () => {
      for (const texture of textures.values()) texture.dispose();
      textures.clear();
    };
  }, [away, pages]);

  return useCallback(
    (index: number) => {
      const page = pages[index];
      if (!page) return fallback;
      let texture = painted.current.get(index);
      if (!texture) {
        texture = createPageTexture(page, index + 1);
        painted.current.set(index, texture);
      }
      return texture;
    },
    [pages, fallback],
  );
}
