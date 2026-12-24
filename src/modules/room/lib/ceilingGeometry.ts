import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createCanvasTexture } from "@/shared/three";
import { CEILING, DOWNLIGHTS, TRAY } from "../config/ceiling";
import { ROOM } from "../config/room";

const { height } = ROOM;
const { drop, beams, ring } = CEILING;

/** Merges the parts into one geometry (one draw call) and frees them. */
function merged(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

const rect = (half: number) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, y]) => new THREE.Vector2(x, y));

/** The lowered border: a square slab with a square hole. */
export function createBorder() {
  const shape = new THREE.Shape(rect(ROOM.width / 2));
  shape.holes.push(new THREE.Path(rect(TRAY)));
  return new THREE.ExtrudeGeometry(shape, { depth: drop, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, height, 0);
}

export function createBeams() {
  return merged(beams.x.map((x) => new THREE.BoxGeometry(beams.width, beams.depth, TRAY * 2).translate(x, height - beams.depth / 2, 0)));
}

/** Everything that shines: the small lights, the strip around the raised middle, the ring. */
export function createLamps() {
  const strip = 0.018;
  const y = height - drop / 2;
  return merged([
    ...DOWNLIGHTS.map(([x, z]) => new THREE.CircleGeometry(0.05, 20).rotateX(Math.PI / 2).translate(x, height - drop - 0.003, z)),
    ...[-1, 1].flatMap((side) => [
      new THREE.BoxGeometry(TRAY * 2, strip, strip).translate(0, y, side * (TRAY - strip / 2)),
      new THREE.BoxGeometry(strip, strip, TRAY * 2).translate(side * (TRAY - strip / 2), y, 0),
    ]),
    new THREE.TorusGeometry(ring.radius, 0.022, 8, 56).rotateX(Math.PI / 2).translate(0, ring.height - 0.018, 0),
  ]);
}

/** Dark metal: the small lights' trims, the ring's body and the wires it hangs from. */
export function createFittings() {
  const hang = height - ring.height;
  return merged([
    ...DOWNLIGHTS.map(([x, z]) => new THREE.RingGeometry(0.05, 0.068, 20).rotateX(Math.PI / 2).translate(x, height - drop - 0.003, z)),
    new THREE.TorusGeometry(ring.radius, 0.028, 6, 56).rotateX(Math.PI / 2).translate(0, ring.height + 0.012, 0),
    new THREE.CylinderGeometry(0.07, 0.07, 0.03, 20).translate(0, height - 0.015, 0),
    ...[0, 1, 2].map((i) => {
      // From the plate in the middle out to the ring.
      const wire = new THREE.CylinderGeometry(0.003, 0.003, Math.hypot(ring.radius, hang), 4);
      return wire
        .rotateZ(Math.atan2(ring.radius, hang))
        .translate(ring.radius / 2, height - hang / 2, 0)
        .rotateY((i * Math.PI * 2) / 3);
    }),
  ]);
}

/** The strip's and the ring's light on the raised middle: bright at the edges and above the ring, fading out between. */
export function createGlowTexture() {
  const size = 256;
  return createCanvasTexture(size, size, (ctx) => {
    const image = ctx.createImageData(size, size);
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const x = ((i + 0.5) / size) * 2 - 1;
        const y = ((j + 0.5) / size) * 2 - 1;
        // Metres from each pair of edges.
        const dx = (1 - Math.abs(x)) * TRAY;
        const dy = (1 - Math.abs(y)) * TRAY;
        const edge = Math.exp(-dx / 0.9) + Math.exp(-dy / 0.9);
        const fromRing = Math.hypot(x, y) * TRAY - ring.radius;
        const middle = 0.45 * Math.exp(-((fromRing / 0.65) ** 2));
        const v = Math.min(1, edge * 0.8 + middle) * 255;
        const at = (j * size + i) * 4;
        image.data[at] = v;
        image.data[at + 1] = v * 0.8;
        image.data[at + 2] = v * 0.56;
        image.data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  });
}
