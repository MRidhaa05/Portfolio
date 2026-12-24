import songs from "../content/songs.json";

/** One song. Title and artist are only there if `content/songs.json` has them. */
export interface Track {
  id: string;
  title?: string;
  artist?: string;
}

export interface Artist {
  name: string;
  songs: Required<Track>[];
}

/** Playlist (channel id) → artist → song title → Spotify track id. */
const SONGS: Record<string, Record<string, Record<string, string>>> = songs;

const byName = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base", numeric: true });

const groups = new Map(
  Object.entries(SONGS).map(([channelId, artists]) => [
    channelId,
    Object.entries(artists)
      .map(([artist, titles]): Artist => ({
        name: artist,
        songs: Object.entries(titles)
          .map(([title, id]) => ({ id, title, artist }))
          .sort((a, b) => byName(a.title, b.title)),
      }))
      .sort((a, b) => byName(a.name, b.name)),
  ]),
);
const NONE: Artist[] = [];

/** A playlist's songs grouped by artist, both A–Z. Only songs whose artist is known are listed. */
export function artistsIn(channelId: string): Artist[] {
  return groups.get(channelId) ?? NONE;
}

/** The same artist's next song in that playlist, going back to their first after the last. */
export function songAfter(channelId: string, track: Track): Track {
  const list = artistsIn(channelId).find((a) => a.name === track.artist)?.songs ?? [track];
  return list[(list.findIndex((s) => s.id === track.id) + 1) % list.length];
}

export const trackLink = (track: Track) => `https://open.spotify.com/track/${track.id}`;

export const songCount = (n: number) => `${n} ${n === 1 ? "song" : "songs"}`;
