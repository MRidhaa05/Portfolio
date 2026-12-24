import * as THREE from "three";

const done = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/**
 * Repairs for the marble pieces: shrinking the model's mesh left dents in the turned
 * parts and uneven shading. `round` makes rings of points that nearly form a circle a
 * true circle again; the shading is then worked out afresh, keeping real edges sharp.
 */
export function polish(source: THREE.BufferGeometry, round: boolean): THREE.BufferGeometry {
  const before = done.get(source);
  if (before) return before;
  const geometry = source.clone();
  const position = floats(source.attributes.position);
  const count = position.count;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const tall = max.y - min.y;
  if (round) {
    const [cx, cz] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
    let points = Array.from({ length: count }, (_, i) => {
      const [x, z] = [position.getX(i) - cx, position.getZ(i) - cz];
      return { r: Math.hypot(x, z), y: position.getY(i) - min.y, angle: Math.atan2(z, x) };
    });
    // Points at about the same height and distance from the axis belong to one ring:
    // averaged over a fine grid of heights and distances, three times over.
    const [up, out] = [tall * 0.008, tall * 0.005];
    const width = Math.ceil((Math.max(max.x - min.x, max.z - min.z) * 1.5) / out) + 1;
    const rows = Math.ceil(tall / up) + 1;
    for (let pass = 0; pass < 3; pass++) {
      const grid = new Float64Array(width * rows * 3);
      for (const p of points) {
        const at = (Math.round(p.y / up) * width + Math.round(p.r / out)) * 3;
        grid[at] += p.r;
        grid[at + 1] += p.y;
        grid[at + 2]++;
      }
      points = points.map((p) => {
        if (p.r < tall * 0.02) return p;
        const [row, column, reach] = [Math.round(p.y / up), Math.round(p.r / out), Math.round((p.r * 0.09) / out)];
        let [r, y, n] = [0, 0, 0];
        for (let i = Math.max(0, row - 2); i <= Math.min(rows - 1, row + 2); i++)
          for (let j = Math.max(0, column - reach); j <= Math.min(width - 1, column + reach); j++) {
            const at = (i * width + j) * 3;
            r += grid[at];
            y += grid[at + 1];
            n += grid[at + 2];
          }
        return { ...p, r: r / n, y: y / n };
      });
    }
    points.forEach((p, i) => position.setXYZ(i, cx + Math.cos(p.angle) * p.r, min.y + p.y, cz + Math.sin(p.angle) * p.r));
  }
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", shading(geometry, position, tall, round ? 0.3 : 0.64));
  done.set(source, geometry);
  return geometry;
}

/** A plain copy of a packed attribute. */
function floats(from: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const out = new THREE.Float32BufferAttribute(from.count * 3, 3);
  for (let i = 0; i < from.count; i++) out.setXYZ(i, from.getX(i), from.getY(i), from.getZ(i));
  return out;
}

/** Smooth normals across texture seams, but not across sharp edges (`sharp` = cosine of the angle). */
function shading(geometry: THREE.BufferGeometry, position: THREE.BufferAttribute, tall: number, sharp: number) {
  const index = geometry.index!;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const whole = (v: number) => Math.round((v / tall) * 4000) + 50000;
  const key = (i: number) => (whole(position.getX(i)) * 1e5 + whole(position.getY(i))) * 1e5 + whole(position.getZ(i));
  const around = new Map<number, THREE.Vector3[]>();
  const own = Array.from({ length: position.count }, () => new THREE.Vector3());
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(position, corners[k]));
    const face = b.sub(a).cross(c.sub(a)).clone(); // as long as the triangle is big
    for (const corner of corners) {
      own[corner].add(face);
      const id = key(corner);
      const there = around.get(id);
      if (there) there.push(face);
      else around.set(id, [face]);
    }
  }
  const normal = new THREE.Float32BufferAttribute(position.count * 3, 3);
  for (let i = 0; i < position.count; i++) {
    const mine = own[i].clone().normalize();
    a.set(0, 0, 0);
    for (const face of around.get(key(i)) ?? []) if (face.dot(mine) > face.length() * sharp) a.add(face);
    if (a.lengthSq() === 0) a.copy(mine);
    a.normalize();
    normal.setXYZ(i, a.x, a.y, a.z);
  }
  return normal;
}
