import { describe, expect, it } from "vitest";
import { createRandom } from "./random";

describe("createRandom", () => {
  it("gives the same sequence for the same seed", () => {
    const a = createRandom(42);
    const b = createRandom(42);
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b));
  });

  it("gives different sequences for different seeds, all within [0, 1)", () => {
    const a = Array.from({ length: 100 }, createRandom(1));
    const b = Array.from({ length: 100 }, createRandom(2));
    expect(a).not.toEqual(b);
    for (const n of [...a, ...b]) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });
});
