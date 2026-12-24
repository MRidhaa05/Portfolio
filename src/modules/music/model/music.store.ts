import { create } from "zustand";
import { MUSIC } from "../config/music";
import { songAfter, type Track } from "../lib/artists";
import { songAfterInPlaylist, songIds, trackOf } from "../lib/playlists";
import type { Song } from "../lib/song";
import type { SpotifyController } from "../lib/spotifyPlayer";
import type { MusicTheme } from "../lib/theme";

/** Which channel the music TV is on. `playing` only becomes true once a visitor picks one. */
type Queue = "playlist" | "artist";

interface MusicState {
  channelId: string;
  playing: boolean;
  /** Is sound coming out right now? (Reported by the player: it can be paused there too.) */
  sounding: boolean;
  /** The listener gets 30-second previews (not signed in to Spotify). */
  preview: boolean;
  /** The current song, once Spotify has told us which one it is. */
  song: Song | null;
  /** The song that was picked, or that the TV has moved on to. */
  track: Track | null;
  /** What plays after it: the rest of the playlist, or the same artist's other songs. */
  queue: Queue;
  /** The Spotify player on the TV, once something has been picked. */
  player: SpotifyController | null;
  /** Play a playlist from its first song. */
  tune: (id: string) => void;
  /** Play one song from the current playlist… */
  playTrack: (track: Track, queue: Queue) => void;
  /** …and, when it ends, the next one in the queue. */
  nextTrack: () => void;
  /** Pause or carry on, from anywhere in the room. */
  togglePause: () => void;
}

export const useMusicStore = create<MusicState>()((set, get) => ({
  channelId: MUSIC[0].id,
  playing: false,
  sounding: false,
  preview: false,
  song: null,
  track: null,
  queue: "playlist",
  player: null,
  tune: (channelId) => {
    const s = get();
    if (s.playing && s.channelId === channelId && s.queue === "playlist") return; // already on
    set({ channelId, song: null });
    const first = songIds(channelId)[0];
    if (first) s.playTrack(trackOf(first), "playlist");
    else set({ playing: true, track: null, song: null, queue: "playlist" }); // no song list: Spotify plays the link
  },
  playTrack: (track, queue) => set({ track, queue, playing: true }), // the last song's colours stay until the new one's are in
  nextTrack: () => {
    const { channelId, track, queue, playTrack } = get();
    if (track) playTrack(queue === "artist" ? songAfter(channelId, track) : songAfterInPlaylist(channelId, track.id), queue);
  },
  togglePause: () => get().player?.togglePlay(),
}));

/** The colours of what's on: the song's cover, or the channel's own until a song plays. */
export function themeOf({ song, channelId }: Pick<MusicState, "song" | "channelId">): MusicTheme {
  return song?.theme ?? (MUSIC.find((c) => c.id === channelId) ?? MUSIC[0]).theme;
}
