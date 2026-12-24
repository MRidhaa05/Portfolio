/**
 * Tidies a Spotify share link (or URI) into a plain link to the same thing, e.g.
 * https://open.spotify.com/intl-de/playlist/37i9…?si=… → https://open.spotify.com/playlist/37i9…
 * (`si` only tracks who shared it.) Returns null if it isn't a playlist, album, artist or track.
 */
export function spotifyLink(link: string): string | null {
  const match =
    link.match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|artist|track)\/([A-Za-z0-9]+)/) ??
    link.match(/^spotify:(playlist|album|artist|track):([A-Za-z0-9]+)$/);
  return match ? `https://open.spotify.com/${match[1]}/${match[2]}` : null;
}
