import * as THREE from "three";
import { createRandom } from "@/shared/lib";

/** Metres; the picture has the same proportions. Thin, so feet don't sink in. */
export const CHESS_RUG = { length: 2.7, width: 1.9, thickness: 0.008, fringe: 0.055 } as const;

const TASSELS = 95;
/** A plain cream spot in the picture, for the fringe and the bound edges. */
const CREAM = [0.8253, 0.4143] as const;

/** A thin slab with the picture on top and a fringe along both short ends. */
export function createRugGeometry() {
  const { length, width, thickness, fringe } = CHESS_RUG;
  const [x, z] = [length / 2, width / 2];
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  type Point = [number, number, number];
  /** Corners anticlockwise, seen from the side it faces. */
  const quad = (corners: Point[], facing: Point, uvs?: [number, number][]) => {
    const first = position.length / 3;
    corners.forEach((corner, i) => {
      position.push(...corner);
      normal.push(...facing);
      uv.push(...(uvs?.[i] ?? CREAM));
    });
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };

  const top = thickness;
  quad([[-x, top, z], [x, top, z], [x, top, -z], [-x, top, -z]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  quad([[-x, 0, z], [x, 0, z], [x, top, z], [-x, top, z]], [0, 0, 1]);
  quad([[x, 0, -z], [-x, 0, -z], [-x, top, -z], [x, top, -z]], [0, 0, -1]);
  quad([[x, 0, z], [x, 0, -z], [x, top, -z], [x, top, z]], [1, 0, 0]);
  quad([[-x, 0, -z], [-x, 0, z], [-x, top, z], [-x, top, -z]], [-1, 0, 0]);

  const random = createRandom(29);
  const pitch = width / TASSELS;
  for (const end of [-1, 1]) {
    for (let i = 0; i < TASSELS; i++) {
      const at = -z + (i + 0.5) * pitch;
      const lean = (random() - 0.5) * pitch * 0.9;
      const tip = end * (x + fringe * (0.8 + random() * 0.2));
      const corners: Point[] = [
        [end * x, top * 0.7, at + pitch * 0.4],
        [tip, top * 0.3, at + pitch * 0.2 + lean],
        [tip, top * 0.3, at - pitch * 0.2 + lean],
        [end * x, top * 0.7, at - pitch * 0.4],
      ];
      quad(end > 0 ? corners : corners.reverse(), [0, 1, 0]);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}
