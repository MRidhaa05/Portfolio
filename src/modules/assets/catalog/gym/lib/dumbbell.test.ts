import { describe, expect, it } from "vitest";
import { dumbbellSize, GRIP } from "./dumbbell";

describe("dumbbell sizing", () => {
  it("stays within real hex-dumbbell lengths at both ends of the rack", () => {
    expect(dumbbellSize(5).length).toBeGreaterThan(0.25);
    expect(dumbbellSize(5).length).toBeLessThan(0.32);
    expect(dumbbellSize(30).length).toBeGreaterThan(0.33);
    expect(dumbbellSize(30).length).toBeLessThan(0.45);
  });

  it("grows heavier dumbbells while keeping the same grip", () => {
    const weights = [5, 7.5, 10, 12.5, 15, 20, 25, 30];
    const sizes = weights.map(dumbbellSize);
    for (let i = 1; i < sizes.length; i++) {
      expect(sizes[i].head).toBeGreaterThan(sizes[i - 1].head);
      expect(sizes[i].length).toBeGreaterThan(sizes[i - 1].length);
    }
    for (const s of sizes) expect(s.length - 2 * (s.collar.length + s.thickness)).toBeCloseTo(GRIP.length);
  });
});
