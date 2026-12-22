/**
 * Public API of the `music` module — the music wall's TV: channels (artists and
 * playlists with colour themes and Spotify links), the on-TV player and the glow.
 */
export { MUSIC, type MusicChannel } from "./config/music";
export { spotifyEmbedUrl } from "./lib/spotify";
export { useMusicStore } from "./model/music.store";
export { MusicTvScreen } from "./ui/MusicTvScreen";
export { MusicAmbience } from "./ui/MusicAmbience";
