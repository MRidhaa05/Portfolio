import { describe, expect, it } from "vitest";
import type { Collider } from "../model/types";
import { clampToBounds, groundHeightAt, resolveHorizontal } from "./collision";

const box: Collider = { minX: 0, maxX: 1, minZ: 0, maxZ: 1, bottom: 0, top: 0.75 };
const RADIUS = 0.25;
const STEP = 0.3;

describe("player collision", () => {
  it("pushes the player out of a box they walk into", () => {
    const p = { x: 1.1, y: 0, z: 0.5 };
    resolveHorizontal(p, RADIUS, [box], STEP);
    expect(p.x).toBeCloseTo(1.25);
    expect(p.z).toBeCloseTo(0.5);
  });

  it("pushes out through the nearest face when the centre is inside", () => {
    const p = { x: 0.9, y: 0, z: 0.5 };
    resolveHorizontal(p, RADIUS, [box], STEP);
    expect(p.x).toBeCloseTo(1.25);
  });

  it("lets the player stand on top of a box", () => {
    const p = { x: 0.5, y: 0.75, z: 0.5 };
    resolveHorizontal(p, RADIUS, [box], STEP);
    expect(p).toEqual({ x: 0.5, y: 0.75, z: 0.5 });
    expect(groundHeightAt(p, RADIUS, [box], STEP)).toBe(0.75);
  });

  it("reports the floor when nothing is underfoot", () => {
    expect(groundHeightAt({ x: 5, y: 0, z: 5 }, RADIUS, [box], STEP)).toBe(0);
  });

  it("keeps the player inside the room", () => {
    const p = { x: -10, y: 0, z: 10 };
    clampToBounds(p, RADIUS, { minX: -6, maxX: 6, minZ: -6, maxZ: 6 });
    expect(p).toEqual({ x: -5.75, y: 0, z: 5.75 });
  });
});
