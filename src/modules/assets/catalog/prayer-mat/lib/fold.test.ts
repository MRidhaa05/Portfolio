import { describe, expect, it } from "vitest";
import { FOLDED, foldPoint, PRAYER_MAT } from "./fold";

const { width, length, thickness } = PRAYER_MAT;

/** Points all over the mat, top and bottom. */
const points = Array.from({ length: 21 * 41 * 2 }, (_, i) => {
  const ix = i % 21;
  const iz = Math.floor(i / 21) % 41;
  return [(ix / 20 - 0.5) * width, i < 21 * 41 ? 0 : thickness, (iz / 40 - 0.5) * length] as const;
});

const extent = (open: number) => {
  const moved = points.map(([x, y, z]) => foldPoint(x, y, z, open));
  return [0, 1, 2].map((axis) => {
    const values = moved.map((p) => p[axis]);
    return { min: Math.min(...values), max: Math.max(...values) };
  });
};

describe("prayer mat folding", () => {
  it("is flat when open", () => {
    for (const [x, y, z] of points) {
      const p = foldPoint(x, y, z, 1);
      expect(p[0]).toBeCloseTo(x, 6);
      expect(p[1]).toBeCloseTo(y, 6);
      expect(p[2]).toBeCloseTo(z, 6);
    }
  });

  it("folds to a quarter of the length and half the width, in the size it says", () => {
    const [x, y, z] = extent(0);
    expect(x.max - x.min).toBeCloseTo(FOLDED.width, 1);
    expect(z.max - z.min).toBeCloseTo(FOLDED.length, 1);
    expect(y.max).toBeCloseTo(FOLDED.height, 3);
    expect((x.max + x.min) / 2).toBeCloseTo(FOLDED.centre[0], 1);
    expect((z.max + z.min) / 2).toBeCloseTo(FOLDED.centre[2], 1);
  });

  it("never goes through the floor on the way", () => {
    for (let open = 0; open <= 1; open += 0.05) expect(extent(open)[1].min).toBeGreaterThan(-1e-6);
  });

  it("keeps the foot end's left corner where it is", () => {
    for (const open of [0, 0.2, 0.5, 0.8, 1]) {
      const p = foldPoint(-width / 2, 0, length / 2, open);
      expect(p[0]).toBeCloseTo(-width / 2, 6);
      expect(p[2]).toBeCloseTo(length / 2, 6);
    }
  });
});
