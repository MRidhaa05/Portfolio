"use client";

import { useEffect, useRef, useState } from "react";
import { lookUpSong } from "../lib/song";
import { loadSpotifyApi, type SpotifyController } from "../lib/spotifyPlayer";
import { useMusicStore } from "../model/music.store";

/**
 * The player is laid out this wide (CSS pixels) and scaled up to fill the TV. Wider than
 * about 760, Spotify's large headlines overlap themselves when they wrap.
 */
const LAYOUT_WIDTH = 700;
/** Milliseconds. Previews are 30 s; only listeners who aren't signed in get them. */
const PREVIEW_LENGTH = 31_000;
/** Milliseconds from the end within which a stop means the song finished. */
const NEAR_END = 1500;
/** Milliseconds a song gets to start before it's skipped (some have no preview, or were removed). */
const START_WITHIN = 12_000;
/** …at most this many in a row, in case nothing plays at all. */
const MAX_SKIPS = 3;
/** Milliseconds a pause must last to count: the player also reports one between songs. */
const PAUSE_SETTLE = 250;

/**
 * Spotify's own player, filling its parent. Starts playing as soon as it's ready, and
 * switches to a new `link` without being rebuilt. Song choice, volume and sign-in are
 * all inside Spotify's player.
 */
export function SpotifyPlayer({ link }: { link: string }) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(link);
  const loaded = useRef<string | null>(null);
  /** Play once the player is ready: true after a pick, false when only reloading. */
  const wanted = useRef(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    let player: SpotifyController | null = null;
    let settling = 0;
    const box = host.current;
    if (box?.parentElement) {
      const scale = box.parentElement.clientWidth / LAYOUT_WIDTH;
      box.style.width = `${LAYOUT_WIDTH}px`;
      box.style.height = `${box.parentElement.clientHeight / scale}px`;
      box.style.transform = `scale(${scale})`;
    }
    let uri: string | undefined;
    let ending = false;
    let finished = false;
    let stalled = 0;
    let skips = 0;
    /** On to the next song, and past it if it won't start. */
    const advance = () => {
      useMusicStore.getState().nextTrack();
      const next = useMusicStore.getState().track?.id;
      window.clearTimeout(stalled);
      stalled = window.setTimeout(() => {
        if (useMusicStore.getState().track?.id !== next || ++skips > MAX_SKIPS) return;
        advance();
      }, START_WITHIN);
    };
    const showSong = (playing: string | undefined) => {
      if (!playing?.startsWith("spotify:track:") || playing === uri) return;
      uri = playing;
      lookUpSong(playing).then(
        (song) => {
          if (!gone && uri === playing) useMusicStore.setState({ song });
        },
        () => {
          if (gone || uri !== playing) return;
          uri = undefined;
          useMusicStore.setState({ song: null }); // the TV keeps the channel's own name and colours
        },
      );
    };
    // Spotify replaces the element it's given, so hand it one React doesn't own.
    const slot = document.createElement("div");
    box?.append(slot);

    loadSpotifyApi()
      .then((api) => {
        if (gone) return;
        loaded.current = latest.current;
        api.createController(slot, { url: latest.current, width: "100%", height: "100%" }, (created) => {
          if (gone) return created.destroy();
          player = created;
          // Fires for the first link and again after every `loadEntity`.
          created.addListener("ready", () => {
            if (wanted.current) created.play();
            wanted.current = false;
          });
          created.addListener("playback_update", ({ data }) => {
            const now = useMusicStore.getState();
            const sounding = !data.isPaused;
            const preview = data.duration > 0 && data.duration < PREVIEW_LENGTH;
            if (now.sounding !== sounding || now.preview !== preview) useMusicStore.setState({ sounding, preview });
            showSong(data.playingURI);

            // Pausing a preview swaps the song list for a "Get Spotify" page. Load the
            // playlist again to get the list back; it then starts from its first song.
            window.clearTimeout(settling);
            if (!data.isPaused && data.position > 0 && data.position < data.duration) {
              window.clearTimeout(stalled);
              skips = 0;
            }

            // The player stops at the end of a song: go on to the next one.
            // Spotify reports that as "playing" at the very end, or as a pause just after it.
            const left = data.duration - data.position;
            const over = data.duration > 0 && (left <= 0 || (ending && data.isPaused && !data.isBuffering));
            ending = !data.isPaused && data.duration > 0 && left < NEAR_END;
            if (data.duration > 0 && left >= NEAR_END && !over) finished = false;
            if (over && now.track) {
              if (finished) return; // reported twice
              finished = true;
              const song = loaded.current;
              advance();
              // The only song there is: load it again, ready to replay.
              if (song && useMusicStore.getState().track?.id === now.track.id) created.loadEntity(song);
              return;
            }
            const midSong = data.position > 0 && data.position < data.duration - 500;
            if (data.isPaused && !data.isBuffering && midSong && preview) {
              const paused = loaded.current;
              settling = window.setTimeout(() => {
                if (!paused || paused !== loaded.current) return;
                created.loadEntity(paused);
              }, PAUSE_SETTLE);
            }
          });
          useMusicStore.setState({ player: created });
          // Another channel was picked while this one was loading.
          if (latest.current !== loaded.current) {
            loaded.current = latest.current;
            created.loadEntity(latest.current);
          }
        });
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });

    return () => {
      gone = true;
      window.clearTimeout(settling);
      window.clearTimeout(stalled);
      player?.destroy();
      slot.remove();
      useMusicStore.setState({ player: null, sounding: false, song: null });
    };
  }, []);

  useEffect(() => {
    latest.current = link;
    const { player } = useMusicStore.getState();
    if (!player || loaded.current === link) return;
    loaded.current = link;
    wanted.current = true;
    player.loadEntity(link);
  }, [link]);

  if (failed) {
    return (
      <div className="flex h-full flex-col justify-center gap-5 rounded-3xl bg-black/25 p-12 text-[28px]">
        <p>Spotify&rsquo;s player didn&rsquo;t load. An ad blocker or the connection may be stopping it.</p>
        <a href={link} target="_blank" rel="noreferrer" className="underline">
          Open it in Spotify
        </a>
      </div>
    );
  }
  return (
    <div className="h-full w-full overflow-hidden rounded-2xl">
      <div ref={host} className="origin-top-left" />
    </div>
  );
}
