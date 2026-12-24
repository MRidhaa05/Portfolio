import { Box3, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { floorForMat } from "./matSpace";

const bounds = { minX: -6, maxX: 6, minZ: -6, maxZ: 6 };
const area = { x: 0, z: 0, yaw: 0, width: 0.7, length: 1.1 };
const box = (min: [number, number, number], max: [number, number, number]) => new Box3(new Vector3(...min), new Vector3(...max));

describe("floor for the prayer mat", () => {
  it("is free on an empty floor, and on a rug", () => {
    expect(floorForMat(area, [], bounds)).toBe(0);
    expect(floorForMat(area, [box([-1, 0, -1], [1, 0.011, 1])], bounds)).toBeCloseTo(0.011);
  });

  it("is not free where something stands, or hangs low", () => {
    expect(floorForMat(area, [box([0.3, 0, 0], [0.5, 0.5, 0.2])], bounds)).toBeNull();
    expect(floorForMat(area, [box([-1, 0.7, -1], [1, 0.75, 1])], bounds)).toBeNull();
    expect(floorForMat(area, [box([-1, 2.2, -1], [1, 2.4, 1])], bounds)).toBe(0);
  });

  it("minds which way it's turned", () => {
    const beside = [box([0.4, 0, -0.1], [0.5, 0.5, 0.1])];
    expect(floorForMat(area, beside, bounds)).toBe(0);
    expect(floorForMat({ ...area, yaw: Math.PI / 2 }, beside, bounds)).toBeNull();
    // Off its corner once it's turned: only its own axes tell.
    const corner = [box([0.37, 0, 0.25], [0.47, 0.5, 0.35])];
    expect(floorForMat({ ...area, yaw: -Math.PI / 4 }, corner, bounds)).toBe(0);
    expect(floorForMat({ ...area, yaw: Math.PI / 4 }, corner, bounds)).toBeNull();
  });

  it("stays inside the walls", () => {
    expect(floorForMat({ ...area, z: -5.6 }, [], bounds)).toBeNull();
  });
});
