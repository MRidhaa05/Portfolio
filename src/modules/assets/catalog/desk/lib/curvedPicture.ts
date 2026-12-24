import * as THREE from "three";
import { SCREEN } from "./dimensions";

/** Depth of the glass at `x` from the middle. */
function depthAt(x: number) {
  const at = Math.abs(x);
  const { curve } = SCREEN;
  const i = Math.max(1, curve.findIndex(([edge]) => edge >= at));
  const [[x0, z0], [x1, z1]] = [curve[i - 1], curve[i]];
  return z0 + ((z1 - z0) * (at - x0)) / (x1 - x0);
}

/**
 * The monitor's picture, shaped like its curved glass and laid out along the curve, so it
 * fills the screen from edge to edge without stretching at the sides. Origin = the middle
 * of the glass's bounding box in x and y; z as on the model.
 */
export function createCurvedPicture() {
  const xs = [...SCREEN.curve.slice(1).map(([x]) => -x).reverse(), ...SCREEN.curve.map(([x]) => x)];
  const along = [0];
  for (let i = 1; i < xs.length; i++) along.push(along[i - 1] + Math.hypot(xs[i] - xs[i - 1], depthAt(xs[i]) - depthAt(xs[i - 1])));
  const length = along[along.length - 1];

  const g = new THREE.PlaneGeometry(SCREEN.width, SCREEN.height, xs.length - 1, 1);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const k = i % xs.length;
    position.setX(i, xs[k]);
    position.setZ(i, depthAt(xs[k]));
    uv.setX(i, along[k] / length);
  }
  g.computeVertexNormals();
  return g;
}
