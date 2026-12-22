/**
 * The music wall's TV. Each entry is a button on the TV; picking it changes the
 * TV's colour theme (and the wall's glow) and plays its Spotify link.
 *
 * `spotify`: paste a Spotify share link — playlist, album or artist
 * (Spotify → ⋯ → Share → Copy link), e.g. https://open.spotify.com/playlist/…
 * Visitors logged in to Spotify hear full songs; others hear 30-second previews.
 */
export interface MusicChannel {
  id: string;
  name: string;
  /** Short line under the name on the TV. */
  subtitle: string;
  spotify: string;
  theme: { from: string; to: string; accent: string };
}

export const MUSIC: MusicChannel[] = [
  { id: "don-toliver", name: "Don Toliver", subtitle: "Artist", spotify: "", theme: { from: "#2a1846", to: "#5b2a7a", accent: "#c79bff" } },
  { id: "the-weeknd", name: "The Weeknd", subtitle: "Artist", spotify: "", theme: { from: "#1a0608", to: "#6e0f19", accent: "#ff3b4e" } },
  { id: "drake", name: "Drake", subtitle: "Artist", spotify: "", theme: { from: "#17130a", to: "#5a4614", accent: "#f2c14e" } },
  { id: "dave", name: "Dave", subtitle: "Artist", spotify: "", theme: { from: "#0b1426", to: "#1e3d6e", accent: "#6fb3ff" } },
  { id: "travis-scott", name: "Travis Scott", subtitle: "Artist", spotify: "", theme: { from: "#1c140c", to: "#5a3b1f", accent: "#e09a4f" } },
  { id: "my-playlist", name: "My playlist", subtitle: "Playlist", spotify: "", theme: { from: "#0e1a14", to: "#1f4d36", accent: "#5ef08a" } },
];
