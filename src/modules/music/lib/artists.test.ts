import { describe, expect, it } from "vitest";
import { MUSIC } from "../config/music";
import { artistsIn, songAfter, trackLink, type Track } from "./artists";
import { spotifyLink } from "./spotify";

describe("songs by artist", () => {
  it.each(MUSIC.map((c) => c.id))("lists %s A–Z with playable links", (id) => {
    const artists = artistsIn(id);
    expect(artists.length).toBeGreaterThan(0);
    const names = artists.map((a) => a.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base", numeric: true })));
    for (const track of artists.flatMap((a) => a.songs)) {
      expect(track.id).toMatch(/^[A-Za-z0-9]{22}$/);
      expect(spotifyLink(trackLink(track))).toBe(trackLink(track));
    }
  });

  it("goes through all of an artist's songs and starts again", () => {
    const artist = artistsIn("vibez").find((a) => a.songs.length > 2)!;
    let track: Track = artist.songs[0];
    const played = artist.songs.map(() => (track = songAfter("vibez", track)).id);
    expect(new Set(played).size).toBe(artist.songs.length);
    expect(track).toEqual(artist.songs[0]);
  });

  it("knows nothing about a playlist that isn't there", () => {
    expect(artistsIn("nope")).toEqual([]);
  });
});
