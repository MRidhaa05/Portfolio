import { describe, expect, it } from "vitest";
import { MUSIC } from "../config/music";
import { spotifyLink } from "./spotify";

describe("spotifyLink", () => {
  it("tidies share links and URIs", () => {
    const plain = "https://open.spotify.com/playlist/2q0eKeH8J9q2roCj7MMM41";
    expect(spotifyLink(`${plain}?si=abc123`)).toBe(plain);
    expect(spotifyLink("https://open.spotify.com/intl-de/playlist/2q0eKeH8J9q2roCj7MMM41")).toBe(plain);
    expect(spotifyLink("spotify:playlist:2q0eKeH8J9q2roCj7MMM41")).toBe(plain);
  });

  it("rejects anything else", () => {
    expect(spotifyLink("")).toBeNull();
    expect(spotifyLink("https://open.spotify.com/user/someone")).toBeNull();
    expect(spotifyLink("https://example.com/open.spotify.com/playlist/abc")).toBeNull();
  });

  it("can read every link on the TV", () => {
    for (const channel of MUSIC) if (channel.spotify) expect(spotifyLink(channel.spotify), channel.name).not.toBeNull();
  });
});
