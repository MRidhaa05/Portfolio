import { describe, expect, it } from "vitest";
import { MUSIC } from "../config/music";
import { artistsIn } from "./artists";
import { songAfterInPlaylist, songIds, trackOf } from "./playlists";

describe("whole playlists", () => {
  it.each(MUSIC.map((c) => c.id))("%s lists each song once, by Spotify id", (id) => {
    const ids = songIds(id);
    expect(ids.length).toBeGreaterThan(100); // more than Spotify's own player lists
    expect(new Set(ids).size).toBe(ids.length);
    for (const song of ids) expect(song).toMatch(/^[A-Za-z0-9]{22}$/);
  });

  it("goes past the 100th song and starts again after the last", () => {
    const ids = songIds("vibez");
    expect(songAfterInPlaylist("vibez", ids[99]).id).toBe(ids[100]);
    expect(songAfterInPlaylist("vibez", ids[ids.length - 1]).id).toBe(ids[0]);
  });

  it("knows the titles in the artist list, and only the id of others", () => {
    const song = artistsIn("vibez")[0].songs[0];
    expect(trackOf(song.id).title).toBe(song.title);
    expect(trackOf("nope")).toEqual({ id: "nope" });
  });
});
