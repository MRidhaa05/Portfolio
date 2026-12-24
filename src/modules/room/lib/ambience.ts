import * as THREE from "three";
import { TIME_OF_DAY, type TimeOfDay, type TimePreset } from "../config/timeOfDay";

/**
 * The room's current lighting, blended towards the chosen time of day. One mutable
 * object, stepped once per frame by `RoomLighting` and read by everything that
 * changes with the time (window sky, lamps, ceiling) — no React re-renders.
 */
export interface Ambience {
  sunPosition: THREE.Vector3;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  keyColor: THREE.Color;
  keyIntensity: number;
  environment: number;
  background: THREE.Color;
  lamps: number;
  screen: number;
  ceiling: number;
  ceilingGlow: number;
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  skyCity: THREE.Color;
  skyDisc: THREE.Color;
  discSize: number;
  stars: number;
  cityLights: number;
}

function fromPreset(p: TimePreset): Ambience {
  return {
    sunPosition: new THREE.Vector3(...p.sun.position),
    sunColor: new THREE.Color(p.sun.color),
    sunIntensity: p.sun.intensity,
    hemiSky: new THREE.Color(p.hemi.sky),
    hemiGround: new THREE.Color(p.hemi.ground),
    hemiIntensity: p.hemi.intensity,
    keyColor: new THREE.Color(p.key.color),
    keyIntensity: p.key.intensity,
    environment: p.environment,
    background: new THREE.Color(p.background),
    lamps: p.lamps,
    screen: p.screen,
    ceiling: p.ceiling,
    ceilingGlow: p.ceilingGlow,
    skyTop: new THREE.Color(p.sky.top),
    skyHorizon: new THREE.Color(p.sky.horizon),
    skyCity: new THREE.Color(p.sky.city),
    skyDisc: new THREE.Color(p.sky.disc),
    discSize: p.sky.discSize,
    stars: p.sky.stars,
    cityLights: p.sky.cityLights,
  };
}

const targets = Object.fromEntries(
  Object.entries(TIME_OF_DAY).map(([id, preset]) => [id, fromPreset(preset)]),
) as Record<TimeOfDay, Ambience>;

/** Live values (start on the default afternoon). */
export const ambience: Ambience = fromPreset(TIME_OF_DAY.afternoon);

const NUMBERS = ["sunIntensity", "hemiIntensity", "keyIntensity", "environment", "lamps", "screen", "ceiling", "ceilingGlow", "discSize", "stars", "cityLights"] as const;
const COLORS = ["sunColor", "hemiSky", "hemiGround", "keyColor", "background", "skyTop", "skyHorizon", "skyCity", "skyDisc"] as const;

/** Move the live values a step towards `time`. `t` = blend amount for this frame (1 = snap). */
export function stepAmbience(time: TimeOfDay, t: number) {
  const target = targets[time];
  for (const key of NUMBERS) ambience[key] += (target[key] - ambience[key]) * t;
  for (const key of COLORS) ambience[key].lerp(target[key], t);
  ambience.sunPosition.lerp(target.sunPosition, t);
}
