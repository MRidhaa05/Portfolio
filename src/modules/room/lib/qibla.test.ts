import { describe, expect, it } from "vitest";
import { bearingToYaw, compassPoint, qiblaFrom, turnTo, yawToBearing } from "./qibla";

describe("qibla", () => {
  it.each([
    ["Cape Town", -33.9249, 18.4241, 23.4, "NNE"],
    ["Johannesburg", -26.2041, 28.0473, 14.6, "NNE"],
    ["London", 51.5074, -0.1278, 119, "ESE"],
    ["New York", 40.7128, -74.006, 58.5, "ENE"],
    ["Jakarta", -6.2088, 106.8456, 295.2, "WNW"],
  ])("from %s", (_, latitude, longitude, degrees, point) => {
    const qibla = qiblaFrom({ latitude, longitude });
    expect(Math.abs(qibla - degrees)).toBeLessThan(0.2);
    expect(compassPoint(qibla)).toBe(point);
  });

  it("turns the short way round", () => {
    expect(turnTo(350, 20)).toBe(30);
    expect(turnTo(20, 350)).toBe(-30);
    expect(turnTo(90, 90)).toBe(0);
  });

  it("goes from turning to bearings and back", () => {
    expect(yawToBearing(0, 0)).toBe(0); // the back wall
    expect(yawToBearing(-Math.PI / 2, 0)).toBeCloseTo(90); // turned right: +X
    for (const north of [0, 75]) expect(yawToBearing(bearingToYaw(23.4, north), north)).toBeCloseTo(23.4);
  });
});
