/** A place on Earth, in degrees (south and west are negative). */
export interface Place {
  latitude: number;
  longitude: number;
}

/** The Kaaba in Makkah. */
export const KAABA: Place = { latitude: 21.4225, longitude: 39.8262 };

const RAD = Math.PI / 180;
const POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

/** The shortest way round the globe from one place to another: degrees clockwise from true north. */
export function bearing(from: Place, to: Place): number {
  const a = from.latitude * RAD;
  const b = to.latitude * RAD;
  const across = (to.longitude - from.longitude) * RAD;
  const east = Math.sin(across) * Math.cos(b);
  const north = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(across);
  return (Math.atan2(east, north) / RAD + 360) % 360;
}

export const qiblaFrom = (place: Place) => bearing(place, KAABA);

/** The nearest of the 16 compass points, e.g. "NNE". */
export const compassPoint = (degrees: number) => POINTS[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16];

/** How far to turn from one bearing to another: -180 to 180, right is positive. */
export const turnTo = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

/**
 * Between compass bearings and turning about Y (radians, 0 = facing -Z, the back wall).
 * `north` is the bearing the back wall faces.
 */
export const yawToBearing = (yaw: number, north: number) => (((north - yaw / RAD) % 360) + 360) % 360;
export const bearingToYaw = (degrees: number, north: number) => (north - degrees) * RAD;
