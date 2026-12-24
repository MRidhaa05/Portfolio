"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { MUSIC } from "../config/music";
import { trackLink } from "../lib/artists";
import { spotifyLink } from "../lib/spotify";
import { themeOf, useMusicStore } from "../model/music.store";
import { ArtistList } from "./ArtistList";
import { ScrollsList, wheelToList } from "./ScrollsList";
import { SongList } from "./SongList";
import { TvPicture } from "./TvPicture";
import { SpotifyPlayer } from "./SpotifyPlayer";

/** Screen size in CSS pixels; 1 px = 1 mm on the TV (see `distanceFactor`). */
const PX_PER_M = 1000;

interface MusicTvScreenProps {
  /** Screen size in metres. */
  width: number;
  height: number;
  /** True while the TV is focused: the screen takes clicks. */
  interactive: boolean;
}

/** Seconds the camera must have been still before the live screen takes over from the picture. */
const SETTLE = 0.15;
/**
 * How far to the side you can look from before the live screen gives way to the picture
 * (cosine of the angle, about 70°). HTML has no back and nothing in the room covers it, so
 * from the side or behind it would show through the speakers and the wall.
 */
const SIDEWAYS = 0.35;
const TABS = ["Playlists", "Songs", "Artists"] as const;
const noop = () => {};

/**
 * The music TV's screen: a list of playlists and a Spotify
 * player, in the colours of what's playing. The live screen is real HTML over the 3D
 * scene, so it only shows while you use the TV; otherwise you see `TvPicture`. It stays
 * mounted, so the music keeps playing while you walk around.
 */
export function MusicTvScreen({ width, height, interactive }: MusicTvScreenProps) {
  const channelId = useMusicStore((s) => s.channelId);
  const playing = useMusicStore((s) => s.playing);
  const tune = useMusicStore((s) => s.tune);
  const channel = MUSIC.find((c) => c.id === channelId) ?? MUSIC[0];
  const track = useMusicStore((s) => s.track);
  const link = !playing ? null : track ? trackLink(track) : spotifyLink(channel.spotify);

  // Mount the HTML one frame after the scene: creating its React root during the
  // scene's first render races with React's own mounting (and it never shows up).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const theme = themeOf(useMusicStore());
  const preview = useMusicStore((s) => s.preview);
  const [live, setLive] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Playlists");
  if (live && !interactive) {
    setLive(false);
    setTab("Playlists"); // the painted picture shows the playlists
  }

  const [inFront, setInFront] = useState(true);
  const visible = live && inFront;

  // Hide (not unmount, so the music keeps playing) unless it's in use and the camera has landed.
  // (`onOcclude` below stops Html switching the player off when the TV is behind you.)
  const screen = useRef<THREE.Group>(null);
  const eye = useRef(new THREE.Vector3());
  const last = useRef(new THREE.Vector3());
  const still = useRef(0);
  useFrame(({ camera }, delta) => {
    if (interactive && screen.current) {
      const from = screen.current.worldToLocal(eye.current.copy(camera.position));
      const front = from.z > from.length() * SIDEWAYS;
      if (front !== inFront) setInFront(front);
    }
    if (!interactive || live) {
      still.current = 0;
      return;
    }
    still.current = camera.position.distanceTo(last.current) < 0.002 ? still.current + delta : 0;
    last.current.copy(camera.position);
    if (still.current > SETTLE) setLive(true);
  });

  return (
    <group ref={screen}>
      <TvPicture width={width} height={height} />
      {ready && (
        <Html style={{ visibility: visible ? "visible" : "hidden" }} onOcclude={noop} transform distanceFactor={(PX_PER_M / 1000) * 0.4} position-z={0.002} zIndexRange={[5, 0]}>
          <div
            onWheel={wheelToList}
            style={{
              width: width * PX_PER_M,
              height: height * PX_PER_M,
              background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
              pointerEvents: visible ? "auto" : "none",
              transition: "background 600ms ease",
            }}
            className="flex gap-8 overflow-hidden p-10 font-sans text-white select-none"
          >
            <div className="flex w-[380px] flex-none flex-col gap-3">
              <div className="flex flex-none gap-6 text-[22px] font-semibold tracking-[0.12em] uppercase">
                {TABS.map((label) => {
                  const on = tab === label;
                  return (
                    <button key={label} type="button" aria-pressed={on} onClick={() => setTab(label)} className={on ? "" : "opacity-50 hover:opacity-80"} style={on ? { boxShadow: `0 4px 0 ${theme.accent}` } : undefined}>
                      {label}
                    </button>
                  );
                })}
              </div>
              {tab !== "Playlists" && <p className="flex-none truncate px-4 text-[20px] opacity-60">{channel.name} · {channel.subtitle}</p>}
              {tab === "Songs" && <SongList key={channel.id} accent={theme.accent} />}
              {tab === "Artists" && <ArtistList key={channel.id} accent={theme.accent} />}
              {tab === "Playlists" && MUSIC.map((c) => {
                const on = c.id === channel.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      tune(c.id);
                      setTab("Songs");
                    }}
                    className="flex items-center gap-4 rounded-2xl px-5 py-3 text-left transition-colors"
                    style={{ background: on ? "rgba(255,255,255,0.16)" : "transparent", boxShadow: on ? `inset 4px 0 0 ${c.theme.accent}` : undefined }}
                  >
                    <span className="h-11 w-11 flex-none rounded-xl" style={{ background: `linear-gradient(135deg, ${c.theme.to}, ${c.theme.accent})` }} />
                    <span>
                      <span className="block text-[27px] leading-tight font-semibold">{c.name}</span>
                      <span className="block text-[20px] opacity-60">{c.subtitle}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <ScrollsList open={`${tab} ${channel.id}`}>
              {link ? (
                <>
                  <div className="min-h-0 flex-1">
                    <SpotifyPlayer link={link} />
                  </div>
                  {preview && <p className="flex-none text-[20px] opacity-70">You&rsquo;re hearing previews. Sign in to Spotify in this browser for full songs.</p>}
                </>
              ) : (
                <div className="flex h-full flex-col justify-center gap-5 rounded-3xl p-12" style={{ background: "rgba(0,0,0,0.25)" }}>
                  <p className="text-[26px] font-semibold tracking-[0.25em] uppercase" style={{ color: channel.theme.accent }}>
                    {playing ? "No link yet" : "Pick something to play"}
                  </p>
                  <p className="text-[64px] leading-tight font-semibold">{channel.name}</p>
                  <p className="max-w-[640px] text-[26px] leading-snug opacity-75">
                    {playing
                      ? "Add a Spotify link for this one in src/modules/music/config/music.ts and it plays here."
                      : "Choose a playlist on the left. It keeps playing while you walk around the room."}
                  </p>
                </div>
              )}
            </ScrollsList>
          </div>
        </Html>
      )}
    </group>
  );
}
