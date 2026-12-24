import * as THREE from "three";
import { createRandom } from "@/shared/lib";
import { createCanvasTexture } from "@/shared/three";

/** The mat's outline: a rectangle with rounded corners, as [x, z] points in order round the edge. */
function outline(width: number, depth: number, radius: number) {
  const points: [number, number][] = [];
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const;
  const SIDE = 24; // points along each side, so the colours blend smoothly
  const corner = (i: number, a: number): [number, number] => [corners[i][0] * (width / 2 - radius) + Math.cos(a) * radius, corners[i][1] * (depth / 2 - radius) + Math.sin(a) * radius];
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k <= 6; k++) points.push(corner(i, ((i + k / 6) * Math.PI) / 2));
    const [x, z] = points[points.length - 1];
    const [tx, tz] = corner((i + 1) % 4, ((i + 1) * Math.PI) / 2);
    for (let k = 1; k < SIDE; k++) points.push([x + ((tx - x) * k) / SIDE, z + ((tz - z) * k) / SIDE]);
  }
  return points;
}

/** The cloth: a flat rounded sheet facing up. Its texture coordinates are metres. */
export function createClothGeometry(width: number, depth: number, radius: number) {
  const shape = new THREE.Shape(outline(width, depth, radius).map(([x, z]) => new THREE.Vector2(x, -z)));
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

/** The light strip round the edge: a thin tube. Across the texture is left to right along the mat. */
export function createEdgeGeometry(width: number, depth: number, radius: number, thick: number) {
  const points = outline(width, depth, radius);
  const sides = 8;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  points.forEach(([x, z], i) => {
    const [ax, az] = points[(i + points.length - 1) % points.length];
    const [bx, bz] = points[(i + 1) % points.length];
    const length = Math.hypot(bx - ax, bz - az);
    const out = [(bz - az) / length, -(bx - ax) / length];
    const next = (i + 1) % points.length;
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const r = Math.cos(a) * thick;
      position.push(x + out[0] * r, Math.sin(a) * thick, z + out[1] * r);
      uv.push(((x / width + 0.5) * 5) / 6, 0.5); // pink at the left end to orange at the right
      const q = (k + 1) % sides;
      index.push(i * sides + k, i * sides + q, next * sides + k, next * sides + k, i * sides + q, next * sides + q);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Once round the rainbow, starting from pink. */
export function createRainbowTexture() {
  const texture = createCanvasTexture(256, 4, (ctx) => {
    for (let x = 0; x < 256; x++) {
      ctx.fillStyle = `hsl(${330 - (x / 256) * 360} 100% 55%)`;
      ctx.fillRect(x, 0, 1, 4);
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** Fine ribbed black cloth; repeats every 4 cm. */
export function createClothTexture() {
  const random = createRandom(5);
  const texture = createCanvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#121214";
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = "#1c1c1f";
      ctx.fillRect(x, 0, 3, 256);
      for (let y = 0; y < 256; y += 8) {
        ctx.fillStyle = `rgba(255,255,255,${0.02 + random() * 0.06})`;
        ctx.fillRect(x + (y % 16 ? 0 : 4), y, 4, 5);
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(25, 25);
  return texture;
}

/** A thin cable along these points (metres). */
export function createCableGeometry(path: [number, number, number][], thick: number) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, "centripetal"), 48, thick, 6);
}
