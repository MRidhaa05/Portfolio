/**
 * Turns a Spotify share link (or URI) into its embeddable player URL, e.g.
 * https://open.spotify.com/playlist/37i9…?si=… → https://open.spotify.com/embed/playlist/37i9…
 * Returns null if it isn't a Spotify playlist/album/artist/track link.
 */
export function spotifyEmbedUrl(link: string): string | null {
  const match =
    link.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|artist|track)\/([A-Za-z0-9]+)/) ??
    link.match(/^spotify:(playlist|album|artist|track):([A-Za-z0-9]+)$/);
  if (!match) return null;
  return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`;
}
