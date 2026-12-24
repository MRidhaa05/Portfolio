import { themeFromPixels, type MusicTheme } from "./theme";

/** The song that's playing: its name, cover and the colours taken from the cover. */
export interface Song {
  title: string;
  cover: HTMLImageElement;
  theme: MusicTheme;
}

const songs = new Map<string, Promise<Song>>();

/**
 * Looks a playing track up with Spotify's public oEmbed service (no key needed).
 * https://developer.spotify.com/documentation/embeds/reference/oembed
 */
export function lookUpSong(uri: string): Promise<Song> {
  let song = songs.get(uri);
  if (!song) {
    song = load(uri);
    songs.set(uri, song);
    song.catch(() => songs.delete(uri)); // offline: try again next time it plays
  }
  return song;
}

/** What Spotify's oEmbed service says about a track. */
export async function askSpotify(uri: string): Promise<{ title: string; thumbnail_url: string }> {
  const response = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(uri)}`);
  if (!response.ok) throw new Error(`Song lookup failed (${response.status})`);
  return response.json();
}

async function load(uri: string): Promise<Song> {
  const { title, thumbnail_url } = await askSpotify(uri);
  const cover = new Image();
  cover.crossOrigin = "anonymous"; // so its pixels can be read and drawn on the TV
  cover.src = thumbnail_url;
  await cover.decode();
  return { title, cover, theme: themeFromPixels(readPixels(cover)) };
}

function readPixels(image: HTMLImageElement) {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, size, size);
  return ctx.getImageData(0, 0, size, size).data;
}
