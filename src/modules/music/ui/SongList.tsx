"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { songIds, trackOf } from "../lib/playlists";
import { titleOf, useTitles } from "../lib/titles";
import { useMusicStore } from "../model/music.store";
import { TvList } from "./TvList";

/** Row height in CSS pixels. Only the rows in view are drawn: a playlist can have 500 songs. */
const ROW = 46;
const SPARE = 3;

/** Every song in the playlist, in order. Pick one and the playlist carries on from there. */
export function SongList({ accent }: { accent: string }) {
  const channelId = useMusicStore((s) => s.channelId);
  const playing = useMusicStore((s) => s.track?.id);
  const playTrack = useMusicStore((s) => s.playTrack);
  const ids = songIds(channelId);
  const list = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ top: 0, height: 700 });

  // Open at the song that's on.
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    const at = songIds(channelId).indexOf(useMusicStore.getState().track?.id ?? "");
    box.scrollTop = Math.max(0, (at - 2) * ROW);
    setView({ top: box.scrollTop, height: box.clientHeight });
  }, [channelId]);

  const first = Math.max(0, Math.floor(view.top / ROW) - SPARE);
  const shown = ids.slice(first, Math.ceil((view.top + view.height) / ROW) + SPARE);
  useTitles(shown);

  return (
    <TvList ref={list} onScroll={(e) => setView({ top: e.currentTarget.scrollTop, height: e.currentTarget.clientHeight })}>
      <div className="relative flex-none" style={{ height: ids.length * ROW }}>
        {shown.map((id, i) => {
          const n = first + i;
          const on = id === playing;
          return (
            <button
              key={id}
              type="button"
              aria-current={on || undefined}
              onClick={() => playTrack(trackOf(id), "playlist")}
              className="absolute inset-x-0 flex items-center gap-3 rounded-xl px-4 text-left text-[22px] hover:bg-white/10"
              style={{ top: n * ROW, height: ROW - 2, ...(on && { background: "rgba(255,255,255,0.16)", boxShadow: `inset 4px 0 0 ${accent}` }) }}
            >
              <span className="w-10 flex-none text-right text-[18px] tabular-nums opacity-50">{n + 1}</span>
              <span className="min-w-0 truncate">{titleOf(id) ?? <span className="opacity-50">Song {n + 1}</span>}</span>
            </button>
          );
        })}
      </div>
    </TvList>
  );
}
