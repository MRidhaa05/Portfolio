import * as THREE from "three";

/** Tall, narrow screens get the chess panel as a sheet along the bottom, others beside the board. */
export const CHESS_SHEET = "(max-width: 899px) and (orientation: portrait)";
/** Same sizes as the panel in ui/chess/ChessOverlay.tsx (pixels / share of the height). */
export const CHESS_PANEL = { width: 384, margin: 16, narrow: 316, sheet: 0.44 } as const;

export const panelWidth = (width: number) => (width < 900 ? CHESS_PANEL.narrow : CHESS_PANEL.width);

/** The part of the screen the panel leaves free: [left, top, width, height]. */
export function freeArea(width: number, height: number): [number, number, number, number] {
  if (width < 900 && height > width) return [0, 52, width, height * (1 - CHESS_PANEL.sheet) - 52];
  return [0, 0, width - panelWidth(width) - CHESS_PANEL.margin, height];
}

/** Half of what the flat board shows, border included (metres, from the middle of the board). */
export const FLAT_HALF = 0.22;
/** Where the flat board goes on the screen: a square, clear of the buttons and the panel. */
export function flatArea(width: number, height: number): [number, number, number, number] {
  const [left, , w, h] = freeArea(width, height);
  const top = 58;
  const bottom = width < 900 && height > width ? 52 + h : height;
  const size = Math.max(120, Math.min(w * 0.97, (bottom - top) * 0.975));
  return [left + (w - size) / 2, top + (bottom - top - size) / 2, size, size];
}

const point = new THREE.Vector3();
const inverse = new THREE.Quaternion();

/**
 * Field of view (degrees) and picture shift (pixels) that fit all the points into the free
 * part of the screen (or exactly into `area`), for a camera at `eye` turned `turn`.
 */
export function fitView(points: THREE.Vector3[], eye: THREE.Vector3, turn: THREE.Quaternion, width: number, height: number, area?: [number, number, number, number]) {
  inverse.copy(turn).invert();
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const p of points) {
    point.subVectors(p, eye).applyQuaternion(inverse);
    const [x, y] = [point.x / -point.z, point.y / -point.z];
    [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
  }
  const [left, top, w, h] = area ?? freeArea(width, height);
  // Pixels per unit of tangent.
  const scale = area ? w / (x1 - x0) : Math.min((w * 0.96) / (x1 - x0), (h * 0.96) / (y1 - y0), height / (2 * Math.tan(THREE.MathUtils.degToRad(20))));
  return {
    fov: THREE.MathUtils.radToDeg(2 * Math.atan(height / 2 / scale)),
    x: ((x0 + x1) / 2) * scale - (left + w / 2 - width / 2),
    y: -((y0 + y1) / 2) * scale - (top + h / 2 - height / 2),
  };
}
