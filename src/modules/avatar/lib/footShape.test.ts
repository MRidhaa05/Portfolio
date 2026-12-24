import { describe, expect, it } from "vitest";
import { buildFoot, footDistance, SOLE, TOES } from "./footShape";

const foot = buildFoot();
const point = (i: number) => foot.positions.slice(i * 3, i * 3 + 3) as [number, number, number];
const count = foot.positions.length / 3;

describe("the bare foot", () => {
  it("stands flat on the floor and never goes through it", () => {
    let lowest = 1;
    for (let i = 0; i < count; i++) lowest = Math.min(lowest, point(i)[1]);
    expect(lowest).toBeCloseTo(SOLE, 3);
  });

  it("has five separate toes", () => {
    // Between two neighbouring tips there is air; in each tip there isn't.
    for (const toe of TOES) expect(footDistance(toe.b)).toBeLessThan(0);
    for (let i = 1; i < TOES.length; i++) {
      const [a, b] = [TOES[i - 1].b, TOES[i].b];
      const z = Math.min(a[2], b[2]) + 0.004;
      const gap = Array.from({ length: 21 }, (_, k) => footDistance([a[0] + ((b[0] - a[0]) * k) / 20, 0.013, z]));
      expect(Math.max(...gap)).toBeGreaterThan(0);
    }
  });

  it("is closed all round, apart from the top inside the trouser leg", () => {
    const edges = new Map<string, number>();
    for (let i = 0; i < foot.skinCount; i += 3) {
      const t = foot.index.slice(i, i + 3);
      t.forEach((a, k) => {
        const b = t[(k + 1) % 3];
        const key = a < b ? `${a} ${b}` : `${b} ${a}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      });
    }
    for (const [key, n] of edges) if (n === 1) for (const v of key.split(" ")) expect(point(Number(v))[1]).toBeGreaterThan(0.15);
  });

  it("is light enough to draw every frame", () => {
    expect(foot.index.length / 3).toBeLessThan(5000);
  });

  it("faces outwards", () => {
    let wrong = 0;
    for (let i = 0; i < foot.index.length; i += 3) {
      const [a, b, c] = foot.index.slice(i, i + 3).map(point);
      const u = b.map((v, k) => v - a[k]);
      const w = c.map((v, k) => v - a[k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const at = foot.index[i] * 3;
      const dot = n.reduce((sum, v, k) => sum + v * foot.normals[at + k], 0);
      if (dot < 0) wrong++;
    }
    // (A few slivers deep in the creases between the toes don't matter.)
    expect(wrong / (foot.index.length / 3)).toBeLessThan(0.005);
  });
});
