import { describe, expect, it } from "vitest";
import { pcVolume } from "./ambientSound";

/** What it used to be, and the quietest of that you could still hear over the room tone. */
const before = (distance: number) => 0.09 * Math.min(1, Math.max(0, 1 - (distance - 0.6) / 3.5));
const QUIETEST_BEFORE = 0.0045;

describe("the PC's hum", () => {
  it("is never louder than the quietest it used to be", () => {
    for (let d = 0; d < 20; d += 0.1) expect(pcVolume(d)).toBeLessThanOrEqual(QUIETEST_BEFORE);
  });

  it("fades with distance just as before", () => {
    for (let d = 0; d < 20; d += 0.1) expect(pcVolume(d) * 20).toBeCloseTo(before(d), 6);
    expect(pcVolume(4.2)).toBe(0);
  });
});
