import * as THREE from "three";
import type { Vec3 } from "@/shared/three";

/** Where the case's fans sit (centre, metres, measured from the model) and which way their lit face points. */
export const FANS: { at: Vec3; faces: "front" | "down" }[] = [
  // Front intake
  { at: [0.0031, 0.3625, -0.195], faces: "front" },
  { at: [0.0031, 0.2288, -0.195], faces: "front" },
  { at: [0.0031, 0.0921, -0.195], faces: "front" },
  // Rear exhaust
  { at: [0.0346, 0.3686, 0.219], faces: "front" },
  // Radiator, under the roof
  { at: [0.021, 0.4634, 0.0892], faces: "down" },
  { at: [0.021, 0.4634, -0.0413], faces: "down" },
];

/** Turns a second: slow enough that you can see the blades go round at 30 frames a second. */
export const SPEED = 1.1;

/** What a vertex belongs to (the shader's `part`). */
const PART = { blade: 0, hub: 1, ring: 2 } as const;

const BLADES = 7;
const HUB = 0.0165;
const TIP = 0.0512;
/** The model's round housing: its bore, outside and half its depth. */
const HOUSING = { inner: 0.0532, outer: 0.0596, half: 0.0148 } as const;

/**
 * One fan, facing +Z, in one geometry: curved blades and a hub, which the shader turns, and
 * the light rings on both faces and round the outside of the housing, which stay put.
 * `part` says which is which; `shade` is how brightly each point is lit.
 */
export function createFanGeometry() {
  const position: number[] = [];
  const part: number[] = [];
  const shade: number[] = [];
  const index: number[] = [];
  /** A grid of points, (u, v) from 0 to 1. */
  const sheet = (kind: number, us: number, vs: number, point: (u: number, v: number) => Vec3, light: (u: number, v: number) => number) => {
    const first = part.length;
    for (let i = 0; i <= us; i++)
      for (let k = 0; k <= vs; k++) {
        position.push(...point(i / us, k / vs));
        part.push(kind);
        shade.push(light(i / us, k / vs));
      }
    for (let i = 0; i < us; i++)
      for (let k = 0; k < vs; k++) {
        const a = first + i * (vs + 1) + k;
        const b = a + vs + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
  };
  const round = (angle: number, radius: number, z: number): Vec3 => [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
  const TURN = Math.PI * 2;

  for (let b = 0; b < BLADES; b++) {
    // u runs from hub to tip, v across the blade from its leading (front) edge to its trailing edge.
    sheet(
      PART.blade,
      7,
      4,
      (u, v) => {
        const width = 0.7 + 0.12 * u;
        return round((b / BLADES) * TURN + 0.5 * u * u - v * width, HUB + (TIP - HUB) * u, 0.0105 - 0.0165 * v + 0.002 * Math.sin(Math.PI * v));
      },
      (u, v) => (1 - 0.78 * v) * (0.6 + 0.4 * u),
    );
  }
  // The hub: its side, and a cap at each end.
  sheet(PART.hub, 28, 1, (u, v) => round(u * TURN, HUB, 0.013 - 0.02 * v), () => 0.6);
  sheet(PART.hub, 28, 1, (u, v) => round(u * TURN, HUB * v, 0.013), (_, v) => 0.35 + 0.65 * v);

  sheet(PART.ring, 56, 1, (u, v) => round(u * TURN, HOUSING.inner + (HOUSING.outer - HOUSING.inner) * v, HOUSING.half), () => 1);
  sheet(PART.ring, 56, 1, (u, v) => round(u * TURN, HOUSING.inner + (HOUSING.outer - HOUSING.inner) * v, -HOUSING.half), () => 1);
  sheet(PART.ring, 56, 1, (u, v) => round(u * TURN, HOUSING.outer, HOUSING.half * (1 - 2 * v)), () => 0.9);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("part", new THREE.Float32BufferAttribute(part, 1));
  geometry.setAttribute("shade", new THREE.Float32BufferAttribute(shade, 1));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

const vertexShader = /* glsl */ `
  attribute float part;
  attribute float shade;
  uniform float uTurn;
  varying vec2 vAt;
  varying float vPart;
  varying float vShade;
  void main() {
    vec3 p = position;
    if (part < 1.5) {
      // Each fan starts from its own angle, so they aren't in step.
      float a = uTurn + dot(instanceMatrix[3].xyz, vec3(31.0, 47.0, 13.0));
      p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy;
    }
    vAt = p.xy;
    vPart = part;
    vShade = shade;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  }
`;

/* The rainbow belongs to the housing: the blades sweep through its colours. */
const fragmentShader = /* glsl */ `
  uniform float uHue;
  varying vec2 vAt;
  varying float vPart;
  varying float vShade;
  void main() {
    float hue = atan(vAt.y, vAt.x) / 6.2831853 + uHue;
    vec3 rainbow = clamp(abs(mod(hue * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    rainbow *= rainbow;
    vec3 color = vPart > 1.5 ? mix(rainbow, vec3(1.0), 0.12) : mix(rainbow, vec3(1.0), 0.1) * vShade * 0.85;
    if (vPart > 0.5 && vPart < 1.5) color = vec3(0.012) * vShade;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createFanMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { uTurn: { value: 0 }, uHue: { value: 0 } },
  });
}
