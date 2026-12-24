/**
 * Public API of the `music` module — the music wall's TV: channels (playlists
 * with colour themes and Spotify links), the on-TV player and the glow.
 */
export { MUSIC, type MusicChannel } from "./config/music";
export { artistsIn, songCount } from "./lib/artists";
export { songIds, trackOf } from "./lib/playlists";
export { titleOf, useTitles } from "./lib/titles";
export { spotifyLink } from "./lib/spotify";
export { menuColours } from "./lib/theme";
export { themeOf, useMusicStore } from "./model/music.store";
export { MusicTvScreen } from "./ui/MusicTvScreen";
export { MusicAmbience } from "./ui/MusicAmbience";
