import { createCanvasTexture } from "@/shared/three";
import type { MusicChannel } from "../config/music";
import type { Track } from "./artists";
import type { Song } from "./song";
import type { MusicTheme } from "./theme";

/** Canvas size: the TV's shape at a resolution that reads well from across the room. */
const TV_CANVAS = { width: 1430, height: 805 } as const;

interface TvPicture {
  channels: MusicChannel[];
  channel: MusicChannel;
  theme: MusicTheme;
  song: Song | null;
  track: Track | null;
  /** Something has been picked. */
  playing: boolean;
  /** …and it isn't paused. */
  sounding: boolean;
}

/** The TV's texture, and a way to repaint it. */
export function createTvPicture() {
  const texture = createCanvasTexture(TV_CANVAS.width, TV_CANVAS.height, () => {});
  const ctx = (texture.image as HTMLCanvasElement).getContext("2d")!;
  return {
    texture,
    paint: (picture: TvPicture) => {
      paintTv(ctx, picture);
      texture.needsUpdate = true;
    },
    dispose: () => texture.dispose(),
  };
}

/** The picture on the TV while you're not using it: the same list, and what's playing. */
function paintTv(ctx: CanvasRenderingContext2D, { channels, channel, theme, song, track, playing, sounding }: TvPicture) {
  const { width: w, height: h } = TV_CANVAS;
  const font = (weight: number, size: number) => `${weight} ${size}px Geist, system-ui, sans-serif`;
  const background = ctx.createLinearGradient(0, 0, w, h);
  background.addColorStop(0, theme.from);
  background.addColorStop(1, theme.to);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = "middle";

  // Channel list, laid out like the live screen (MusicTvScreen).
  ctx.fillStyle = "#ffffff";
  ctx.font = font(600, 22);
  ctx.letterSpacing = "2.6px";
  ctx.fillText("PLAYLISTS", 40, 56);
  const tab = ctx.measureText("PLAYLISTS").width;
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillText("SONGS", 64 + tab, 56);
  ctx.fillText("ARTISTS", 88 + tab + ctx.measureText("SONGS").width, 56);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(40, 73, tab, 4);
  ctx.letterSpacing = "0px";
  channels.forEach((c, i) => {
    const y = 85 + i * 105;
    if (c.id === channel.id) {
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      roundRect(ctx, 40, y, 380, 93, 16);
      ctx.fill();
    }
    const chip = ctx.createLinearGradient(60, y + 24, 104, y + 68);
    chip.addColorStop(0, c.theme.to);
    chip.addColorStop(1, c.theme.accent);
    ctx.fillStyle = chip;
    roundRect(ctx, 60, y + 24, 44, 44, 12);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = font(600, 27);
    ctx.fillText(c.name, 120, y + 33, 285);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = font(400, 20);
    ctx.fillText(c.subtitle, 120, y + 66, 285);
  });

  // Now playing.
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  roundRect(ctx, 452, 40, 938, 725, 24);
  ctx.fill();
  const cover = 380;
  const left = song ? 500 + cover + 40 : 510;
  const room = 1350 - left;
  if (song) ctx.drawImage(song.cover, 500, 212, cover, cover);
  ctx.fillStyle = theme.accent;
  ctx.font = font(600, 26);
  ctx.letterSpacing = "5px";
  ctx.fillText(!playing ? "PICK SOMETHING TO PLAY" : sounding ? "NOW PLAYING" : "PAUSED", left, 300, room);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = "#ffffff";
  ctx.font = font(600, song ? 44 : 64);
  const lines = wrap(ctx, song?.title ?? track?.title ?? channel.name, room, 3);
  const step = song ? 54 : 74;
  lines.forEach((line, i) => ctx.fillText(line, left, 365 + i * step));
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = font(400, 26);
  ctx.fillText(track?.artist ? `${track.artist} · ${channel.name}` : song ? `${channel.name} · Spotify` : channel.subtitle, left, 365 + lines.length * step + 6, room);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Breaks text into at most `max` lines, ending in … if there's more. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > width) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  lines.push(line);
  if (lines.length <= max) return lines;
  return [...lines.slice(0, max - 1), `${lines[max - 1]}…`];
}
