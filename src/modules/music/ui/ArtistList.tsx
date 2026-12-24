"use client";

import { useState } from "react";
import { artistsIn, songCount } from "../lib/artists";
import { useMusicStore } from "../model/music.store";
import { TvList } from "./TvList";

/** The playlist's songs grouped by artist. Pick an artist to open their songs, then a song to play it. */
export function ArtistList({ accent }: { accent: string }) {
  const channelId = useMusicStore((s) => s.channelId);
  const track = useMusicStore((s) => s.track);
  const playTrack = useMusicStore((s) => s.playTrack);
  const [open, setOpen] = useState<string | null>(track?.artist ?? null);

  return (
    <TvList>
      {artistsIn(channelId).map((artist) => {
        const expanded = open === artist.name;
        return (
          <div key={artist.name} className="flex-none">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? null : artist.name)}
              className="flex w-full items-baseline justify-between gap-3 rounded-xl px-4 py-2 text-left hover:bg-white/10"
            >
              <span className="min-w-0 truncate text-[25px] font-semibold">{artist.name}</span>
              <span className="flex-none text-[19px] opacity-60">{songCount(artist.songs.length)}</span>
            </button>
            {expanded &&
              artist.songs.map((song) => {
                const on = song.id === track?.id;
                return (
                  <button
                    key={song.id}
                    type="button"
                    aria-current={on || undefined}
                    onClick={() => playTrack(song, "artist")}
                    className="block w-full truncate rounded-xl py-2 pr-4 pl-8 text-left text-[22px] hover:bg-white/10"
                    style={on ? { background: "rgba(255,255,255,0.16)", boxShadow: `inset 4px 0 0 ${accent}` } : undefined}
                  >
                    {song.title}
                  </button>
                );
              })}
          </div>
        );
      })}
    </TvList>
  );
}
