"use client";

import { useEffect, useState } from "react";
import { askSpotify } from "./song";
import { trackOf } from "./playlists";

/** Milliseconds a song must stay in view before its title is asked for (scrolling past doesn't count). */
const LINGER = 150;
const AT_ONCE = 8;

/** Titles Spotify has told us. Kept in memory only, so they're never out of date for long. */
const titles = new Map<string, string>();
const waiting = new Set<string>();
const listeners = new Set<() => void>();
let asking = 0;

export const titleOf = (id: string): string | undefined => trackOf(id).title ?? titles.get(id);

function ask() {
  while (asking < AT_ONCE && waiting.size) {
    const id = [...waiting].at(-1)!; // newest first: that's what's on screen now
    waiting.delete(id);
    asking++;
    askSpotify(`spotify:track:${id}`)
      .then(({ title }) => {
        titles.set(id, title);
        listeners.forEach((tell) => tell());
      })
      .catch(() => {}) // the list shows its number instead
      .finally(() => {
        asking--;
        ask();
      });
  }
}

/** Fetches the titles of the songs in view that we don't have yet; read them with `titleOf`. */
export function useTitles(ids: string[]) {
  const [, redraw] = useState(0);
  useEffect(() => {
    const tell = () => redraw((n) => n + 1);
    listeners.add(tell);
    return () => void listeners.delete(tell);
  }, []);

  const key = ids.join();
  useEffect(() => {
    const missing = key.split(",").filter((id) => id && !titleOf(id));
    const timer = window.setTimeout(() => {
      waiting.clear(); // out of view by now
      missing.reverse().forEach((id) => waiting.add(id)); // so the top one is asked for first
      ask();
    }, LINGER);
    return () => window.clearTimeout(timer);
  }, [key]);
}
