import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createRandom } from "@/shared/lib";

type Triple = [number, number, number];

/** Metres of wood covered by one repeat of the grain texture. */
const GRAIN = 0.7;

/**
 * Collects the pieces of an object that share a material and bakes them into one geometry,
 * so a detailed model still costs one draw call per material.
 */
export function createParts(seed = 1) {
  const random = createRandom(seed);
  const parts: THREE.BufferGeometry[] = [];

  const add = (geometry: THREE.BufferGeometry, at: Triple = [0, 0, 0]) => {
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    if (plain !== geometry) geometry.dispose();
    parts.push(plain.translate(...at));
  };

  /** A box with softened edges, centred on `at`. */
  const box = (size: Triple, at: Triple, radius = 0.002) =>
    add(new RoundedBoxGeometry(...size, 1, Math.min(radius, Math.min(...size) / 2.2)), at);

  /** A box cut from timber: the grain runs along its longest side and starts somewhere new on each board. */
  const board = (size: Triple, at: Triple, radius = 0.002) => {
    const g = new RoundedBoxGeometry(...size, 1, Math.min(radius, Math.min(...size) / 2.2));
    const long = size.indexOf(Math.max(...size));
    const shift = [random(), random()];
    const { position, normal, uv } = g.attributes;
    for (let i = 0; i < position.count; i += 3) {
      // One flat direction per triangle, so the rounded edges don't smear.
      const n = [0, 1, 2].map((a) => Math.abs(normal.getComponent(i, a) + normal.getComponent(i + 1, a) + normal.getComponent(i + 2, a)));
      const facing = n.indexOf(Math.max(...n));
      const [a, b] = [0, 1, 2].filter((axis) => axis !== facing);
      const [along, across] = b === long ? [b, a] : [a, b];
      for (let k = i; k < i + 3; k++) {
        uv.setXY(k, position.getComponent(k, along) / GRAIN + shift[0], position.getComponent(k, across) / GRAIN + shift[1]);
      }
    }
    add(g, at);
  };

  /** A turned piece facing +Z. The profile is [radius, z] pairs from the rim to the middle. */
  const turned = (profile: [number, number][], at: Triple, segments = 40) =>
    add(new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), segments).rotateX(Math.PI / 2), at);

  /** One geometry holding everything added so far. */
  const merge = () => {
    const merged = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    return merged;
  };

  return { add, box, board, turned, merge, random };
}
