import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { OVERVIEW_FOV, ROOM } from "../config/room";
import { useRoomStore } from "../model/room.store";
import { behindView, gymMaxDistance, isGym, lowestAt, roomAlong, widerFov } from "./gymCamera";
import { stationOf, usesEyeView } from "./station";

const STATIONS = ["deadlift", "dumbbells", "bench"];

describe("zooming out in the gym", () => {
  it("covers every gym station and nothing else", () => {
    for (const id of STATIONS) expect(isGym(id), id).toBe(true);
    for (const id of ["chess", "desk", "wardrobe", null]) expect(isGym(id)).toBe(false);
  });

  it("never leaves the room, whichever way you look", () => {
    for (const id of STATIONS) {
      const from = new THREE.Vector3(...behindView(stationOf(id)!).target);
      for (let polar = 0.15; polar <= 1.45; polar += 0.13)
        for (let turn = 0; turn < Math.PI * 2; turn += 0.1) {
          const dir = new THREE.Vector3().setFromSphericalCoords(1, polar, turn);
          const at = from.clone().addScaledVector(dir, Math.min(gymMaxDistance(0.46), roomAlong(from, dir)));
          expect(Math.abs(at.x)).toBeLessThan(ROOM.width / 2 - 0.1);
          expect(Math.abs(at.z)).toBeLessThan(ROOM.depth / 2 - 0.1);
          expect(at.y).toBeLessThan(ROOM.height - 0.1);
          expect(at.y).toBeGreaterThan(0.2);
        }
    }
  });

  it("goes over the dumbbell rack instead of behind it", () => {
    const [, , z] = stationOf("dumbbells")!.position;
    expect(lowestAt(-5.8, z)).toBeCloseTo(1.4);
    expect(lowestAt(-3, z)).toBeCloseTo(0.25);
    expect(lowestAt(-5.8, z - 3)).toBeCloseTo(0.25);
  });

  it("widens the view only when a wall is in the way", () => {
    expect(widerFov(3, 3)).toBeCloseTo(OVERVIEW_FOV);
    expect(widerFov(6, 3)).toBeGreaterThan(OVERVIEW_FOV + 20);
    expect(widerFov(60, 3)).toBeLessThan(80);
  });

  it("starts over your shoulder, inside the room", () => {
    for (const id of ["dumbbells", "bench"]) {
      const view = behindView(stationOf(id)!);
      const target = new THREE.Vector3(...view.target);
      const out = new THREE.Vector3(...view.camera).sub(target);
      expect(roomAlong(target, out.clone().normalize())).toBeGreaterThan(out.length());
    }
  });

  it("puts you back on your feet when you leave after pulling back", () => {
    const room = useRoomStore.getState();
    room.focus("dumbbells", "firstPerson");
    expect(usesEyeView("dumbbells", useRoomStore.getState().focusView)).toBe(true);
    room.pullBack(true);
    expect(usesEyeView("dumbbells", useRoomStore.getState().focusView)).toBe(false);
    room.pullBack(false);
    expect(useRoomStore.getState().focusView).toBe("firstPerson");
    room.pullBack(true);
    room.clearFocus();
    expect(useRoomStore.getState().mode).toBe("firstPerson");
    room.focus("dumbbells");
    room.pullBack(true); // came from the overview: there are no eyes to pull back from
    expect(useRoomStore.getState().focusView).toBe("thirdPerson");
  });
});
