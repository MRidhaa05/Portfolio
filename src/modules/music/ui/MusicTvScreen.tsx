"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import { MUSIC } from "../config/music";
import { spotifyEmbedUrl } from "../lib/spotify";
import { useMusicStore } from "../model/music.store";

/** Screen size in CSS pixels; 1 px = 1 mm on the TV (see `distanceFactor`). */
const PX_PER_M = 1000;

interface MusicTvScreenProps {
  /** Screen size in metres. */
  width: number;
  height: number;
  /** True while the TV is focused: the screen takes clicks. */
  interactive: boolean;
  /**
   * Is the screen out of sight from this camera (e.g. a wall in between)? The HTML
   * screen is drawn over the 3D scene, so walls can't hide it by themselves.
   */
  isHidden?: (camera: THREE.Camera) => boolean;
}

/**
 * The music TV's screen: a channel list (artists and your playlists) and a Spotify
 * player, themed in the chosen artist's colours. Real HTML placed on the TV in 3D,
 * so the Spotify player keeps playing while you walk around.
 */
export function MusicTvScreen({ width, height, interactive, isHidden }: MusicTvScreenProps) {
  const channelId = useMusicStore((s) => s.channelId);
  const playing = useMusicStore((s) => s.playing);
  const tune = useMusicStore((s) => s.tune);
  const channel = MUSIC.find((c) => c.id === channelId) ?? MUSIC[0];
  const embed = playing ? spotifyEmbedUrl(channel.spotify) : null;

  // Mount the HTML one frame after the scene: creating its React root during the
  // scene's first render races with React's own mounting (and it never shows up).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Hide (not unmount, so the music keeps playing) whenever it's out of sight.
  const screen = useRef<HTMLDivElement>(null);
  useFrame(({ camera }) => {
    const el = screen.current;
    if (!el) return;
    const visibility = isHidden?.(camera) ? "hidden" : "visible";
    if (el.style.visibility !== visibility) el.style.visibility = visibility;
  });

  if (!ready) return null;

  return (
    <Html ref={screen} transform distanceFactor={(PX_PER_M / 1000) * 0.4} position-z={0.002} zIndexRange={[5, 0]}>
      <div
        style={{
          width: width * PX_PER_M,
          height: height * PX_PER_M,
          background: `linear-gradient(135deg, ${channel.theme.from}, ${channel.theme.to})`,
          pointerEvents: interactive ? "auto" : "none",
          transition: "background 600ms ease",
        }}
        className="flex gap-8 overflow-hidden p-10 font-sans text-white select-none"
      >
        <div className="flex w-[380px] flex-none flex-col gap-3">
          <p className="text-[22px] font-semibold tracking-[0.3em] uppercase opacity-70">Music</p>
          {MUSIC.map((c) => {
            const on = c.id === channel.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => tune(c.id)}
                className="flex items-center gap-4 rounded-2xl px-5 py-3 text-left transition-colors"
                style={{ background: on ? "rgba(255,255,255,0.16)" : "transparent", boxShadow: on ? `inset 4px 0 0 ${c.theme.accent}` : undefined }}
              >
                <span className="h-11 w-11 flex-none rounded-xl" style={{ background: `linear-gradient(135deg, ${c.theme.to}, ${c.theme.accent})` }} />
                <span>
                  <span className="block text-[30px] leading-tight font-semibold">{c.name}</span>
                  <span className="block text-[20px] opacity-60">{c.subtitle}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-6">
          {embed ? (
            <iframe
              title={`Spotify: ${channel.name}`}
              src={embed}
              className="h-full w-full rounded-2xl border-0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full flex-col justify-center gap-5 rounded-3xl p-12" style={{ background: "rgba(0,0,0,0.25)" }}>
              <p className="text-[26px] font-semibold tracking-[0.25em] uppercase" style={{ color: channel.theme.accent }}>
                {playing ? "No link yet" : "Pick something to play"}
              </p>
              <p className="text-[64px] leading-tight font-semibold">{channel.name}</p>
              <p className="max-w-[640px] text-[26px] leading-snug opacity-75">
                {playing
                  ? "Add a Spotify link for this one in src/modules/music/config/music.ts and it plays here."
                  : "Choose an artist or playlist on the left. It keeps playing while you walk around the room."}
              </p>
            </div>
          )}
        </div>
      </div>
    </Html>
  );
}
