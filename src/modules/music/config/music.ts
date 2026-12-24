import { songCount } from "../lib/artists";
import { songIds } from "../lib/playlists";
import type { MusicTheme } from "../lib/theme";

/**
 * The music wall's TV. Each entry is a button on the TV; picking it changes the
 * TV's colour theme (and the wall's glow) and plays its Spotify link.
 *
 * `spotify`: paste a Spotify share link — playlist, album or artist
 * (Spotify → ⋯ → Share → Copy link), e.g. https://open.spotify.com/playlist/…
 * Spotify's own player lists only a playlist's first 100 songs, so the TV plays the songs in
 * `content/playlists.json` one by one (paste track ids there, under the entry's `id`). Without
 * a list there it plays the link itself, which must be public. Full songs need the listener
 * to be signed in to Spotify in the same browser; everyone else hears short previews. The
 * songs under "Artists" come from `content/songs.json`.
 */
export interface MusicChannel {
  id: string;
  name: string;
  /** Short line under the name on the TV. */
  subtitle: string;
  spotify: string;
  /** Used until a song is playing; then the song's cover sets the colours. */
  theme: MusicTheme;
}

export const MUSIC: MusicChannel[] = [
  {
    id: "2000-hits",
    name: "2000>Hits",
    subtitle: songCount(songIds("2000-hits").length),
    spotify: "https://open.spotify.com/playlist/2q0eKeH8J9q2roCj7MMM41",
    theme: { from: "#0e1a14", to: "#1f4d36", accent: "#5ef08a" },
  },
  {
    id: "rap-drillers",
    name: "Rap & Drillers INNIT",
    subtitle: songCount(songIds("rap-drillers").length),
    spotify: "https://open.spotify.com/playlist/422esUI4b4MluNVrlO2r5O",
    theme: { from: "#0a1524", to: "#1b395f", accent: "#6ca1e5" },
  },
  {
    id: "vibez",
    name: "VIBEZ",
    subtitle: songCount(songIds("vibez").length),
    spotify: "https://open.spotify.com/playlist/4qncndMCVPASSaK9sjpQOb",
    theme: { from: "#1d1233", to: "#46296f", accent: "#b98cf0" },
  },
  {
    id: "old-school",
    name: "Old School",
    subtitle: songCount(songIds("old-school").length),
    spotify: "https://open.spotify.com/playlist/5ulXi30VpbBOX4aKOSHbdd",
    theme: { from: "#241b0a", to: "#5f471b", accent: "#e5ba6c" },
  },
];
