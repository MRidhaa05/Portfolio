import playlists from "../content/playlists.json";
import { artistsIn, type Track } from "./artists";

/** Channel id → every song in the playlist, in order (Spotify track ids). */
const PLAYLISTS: Record<string, string[]> = playlists;

/** Songs whose title we already have (see `content/songs.json`). */
const known = new Map(
  Object.keys(PLAYLISTS)
    .flatMap(artistsIn)
    .flatMap((a) => a.songs)
    .map((s) => [s.id, s]),
);

export const songIds = (channelId: string): string[] => PLAYLISTS[channelId] ?? [];

/** A song by its id, with its title and artist if we have them. */
export const trackOf = (id: string): Track => known.get(id) ?? { id };

/** The song after this one in the playlist, going back to the first after the last. */
export function songAfterInPlaylist(channelId: string, id: string): Track {
  const ids = songIds(channelId);
  return ids.length ? trackOf(ids[(ids.indexOf(id) + 1) % ids.length]) : trackOf(id);
}
