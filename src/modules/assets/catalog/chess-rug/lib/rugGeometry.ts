import * as THREE from "three";

/** Metres; the picture has the same proportions. Thin, so feet don't sink in. */
export const CHESS_RUG = { length: 2.7, width: 1.9, thickness: 0.012, corner: 0.05 } as const;

/** A thin slab with softly rounded corners, the picture laid over it from above. */
export function createRugGeometry() {
  const { length, width, thickness, corner: r } = CHESS_RUG;
  const [x, y] = [length / 2, width / 2];
  const outline = new THREE.Shape()
    .moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
    .lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false)
    .lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
    .lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: thickness, bevelEnabled: false, curveSegments: 6 });
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / length + 0.5, position.getY(i) / width + 0.5);
  return geometry.rotateX(-Math.PI / 2);
}
