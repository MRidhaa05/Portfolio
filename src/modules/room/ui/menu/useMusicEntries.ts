"use client";

import { useState } from "react";
import { artistsIn, MUSIC, songCount, songIds, titleOf, trackOf, useMusicStore, useTitles } from "@/modules/music";
import { travelToItem } from "./actions";
import type { MenuEntry } from "./useMenuEntries";

/** Songs shown at a time in "All songs". */
const PAGE = 25;
const NONE: string[] = [];

/** The Music sub-menu: playlists, then the chosen playlist's songs, or its artists and their songs. */
export function useMusicEntries(): MenuEntry[] {
  const channelId = useMusicStore((s) => s.channelId);
  const playing = useMusicStore((s) => s.playing);
  const player = useMusicStore((s) => s.player);
  const sounding = useMusicStore((s) => s.sounding);
  const song = useMusicStore((s) => s.song);
  const track = useMusicStore((s) => s.track);
  const queue = useMusicStore((s) => s.queue);
  const tune = useMusicStore((s) => s.tune);
  const playTrack = useMusicStore((s) => s.playTrack);
  const togglePause = useMusicStore((s) => s.togglePause);
  const [view, setView] = useState<"playlists" | "artists" | { artist: string } | { page: number }>("playlists");

  const channel = MUSIC.find((c) => c.id === channelId) ?? MUSIC[0];
  const artists = artistsIn(channel.id);
  const ids = songIds(channel.id);
  const start = typeof view === "object" && "page" in view && view.page * PAGE < ids.length ? view.page * PAGE : null;
  const shown = start === null ? NONE : ids.slice(start, start + PAGE);
  useTitles(shown);
  const pause: MenuEntry[] = player
    ? [
        {
          id: "pause",
          label: sounding ? "Pause" : "Play",
          sub: song?.title,
          icon: sounding ? "mute" : "sound",
          hint: sounding ? "Pause the music TV." : "Carry on playing on the music TV.",
          onSelect: togglePause,
        },
      ]
    : [];

  if (start !== null) {
    const page = start / PAGE;
    const pageRow = (to: number, label: string): MenuEntry => ({
      id: `page:${to}`,
      label,
      sub: `Songs ${to * PAGE + 1} to ${Math.min(ids.length, (to + 1) * PAGE)} of ${ids.length}`,
      icon: "folder",
      hint: `More of ${channel.name}.`,
      opens: true,
      onSelect: () => setView({ page: to }),
    });
    return [
      { id: "back", label: "Back to playlists", sub: channel.name, icon: "folder", hint: `All ${songCount(ids.length)} in ${channel.name}.`, opens: true, onSelect: () => setView("playlists") },
      ...pause,
      ...(page > 0 ? [pageRow(page - 1, "Earlier songs")] : []),
      ...shown.map((id, i) => {
        const title = titleOf(id) ?? `Song ${start + i + 1}`;
        return {
          id,
          label: title,
          sub: `${start + i + 1} of ${ids.length}`,
          icon: "note" as const,
          hint: `Play ${title}, then the rest of ${channel.name}.`,
          active: id === track?.id,
          onSelect: () => playTrack(trackOf(id), "playlist"),
        };
      }),
      ...(start + PAGE < ids.length ? [pageRow(page + 1, "More songs")] : []),
    ];
  }

  if (view === "artists") {
    return [
      { id: "back", label: "Back to playlists", sub: channel.name, icon: "folder", hint: `Artists in ${channel.name}.`, opens: true, onSelect: () => setView("playlists") },
      ...pause,
      ...artists.map((a) => ({
        id: `artist:${a.name}`,
        label: a.name,
        sub: songCount(a.songs.length),
        icon: "user" as const,
        hint: `See the ${a.name} songs in ${channel.name}.`,
        active: queue === "artist" && a.name === track?.artist,
        opens: true,
        onSelect: () => setView({ artist: a.name }),
      })),
    ];
  }

  const artist = typeof view === "object" && "artist" in view ? artists.find((a) => a.name === view.artist) : undefined;
  if (artist) {
    return [
      { id: "back", label: "Back to artists", sub: artist.name, icon: "folder", hint: `${artist.name} songs in ${channel.name}.`, opens: true, onSelect: () => setView("artists") },
      ...pause,
      ...artist.songs.map((s) => ({
        id: s.id,
        label: s.title,
        sub: s.artist,
        icon: "note" as const,
        hint: `Play ${s.title}, then the other ${s.artist} songs.`,
        active: s.id === track?.id,
        onSelect: () => playTrack(s, "artist"),
      })),
    ];
  }

  return [
    ...pause,
    ...MUSIC.map((c) => ({
      id: c.id,
      label: c.name,
      sub: c.subtitle,
      icon: "note" as const,
      hint: c.spotify ? `Play ${c.name} on the music TV.` : `Tune the music TV to ${c.name} (no Spotify link yet).`,
      active: playing && c.id === channelId,
      swatches: [c.theme.accent],
      onSelect: () => tune(c.id),
    })),
    {
      id: "songs",
      label: "All songs",
      sub: `${channel.name} · ${songCount(ids.length)}`,
      icon: "music",
      hint: `Every song in ${channel.name}. Pick one and it plays on from there.`,
      opens: true,
      onSelect: () => setView({ page: Math.floor(Math.max(0, ids.indexOf(track?.id ?? "")) / PAGE) }),
    },
    { id: "artists", label: "Songs by artist", sub: channel.name, icon: "user", hint: `Pick an artist from ${channel.name}, then a song.`, opens: true, onSelect: () => setView("artists") },
    { id: "wall", label: "Go to the music wall", icon: "pin", hint: "Teleport to the TV.", onSelect: () => travelToItem("music-tv") },
  ];
}
