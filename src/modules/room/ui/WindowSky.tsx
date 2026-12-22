"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { useDisposable } from "@/shared/three";
import { ROOM } from "../config/room";
import { ambience } from "../lib/ambience";

const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/*
 * The view through the window, worked out from the direction you look through it,
 * so it behaves like a sky far away (no flat backdrop to spot, nothing poking out
 * above the walls in the overview). A gradient sky, the sun or moon, stars, and a
 * distant skyline whose windows light up in the evening.
 */
const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uCity;
  uniform vec3 uDisc;
  uniform vec3 uSunDir;
  uniform float uDiscSize;
  uniform float uStars;
  uniform float uCityLights;
  uniform float uTime;
  varying vec3 vWorld;

  float hash(float n) { return fract(sin(n) * 43758.5453123); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

  void main() {
    vec3 dir = normalize(vWorld - cameraPosition);
    float h = dir.y;
    // Sky gradient, a little brighter towards the sun.
    vec3 sky = mix(uHorizon, uTop, smoothstep(-0.02, 0.55, h));
    float toSun = max(dot(dir, uSunDir), 0.0);
    sky += uDisc * pow(toSun, 24.0) * 0.35;

    // Stars (twinkling), fading towards the horizon.
    vec2 starCell = floor(vec2(atan(dir.x, -dir.z), h) * 220.0);
    float star = step(0.992, hash2(starCell));
    float twinkle = 0.6 + 0.4 * sin(uTime * 2.0 + hash2(starCell + 3.1) * 40.0);
    sky += vec3(star * twinkle * uStars * smoothstep(0.03, 0.2, h));

    // Sun / moon disc with a soft glow.
    float disc = smoothstep(cos(uDiscSize), cos(uDiscSize * 0.82), toSun);
    sky = mix(sky, uDisc, disc);

    // Distant skyline: blocks of different heights along the horizon.
    float az = atan(dir.x, -dir.z);
    float block = floor(az * 34.0);
    float top = 0.012 + 0.07 * hash(block) * hash(block + 11.0) + 0.02 * step(0.8, hash(block + 5.0));
    vec3 color = sky;
    if (h < top) {
      vec3 city = mix(uCity, uHorizon, 0.18 + 0.22 * hash(block + 2.0));
      // Little lit windows in the evening.
      vec2 win = vec2(fract(az * 34.0 * 7.0), fract(h * 260.0));
      vec2 winId = vec2(floor(az * 34.0 * 7.0), floor(h * 260.0));
      float pane = step(0.3, win.x) * step(win.x, 0.75) * step(0.35, win.y) * step(win.y, 0.8);
      float lit = step(0.62, hash2(winId)) * pane * uCityLights;
      color = mix(city, vec3(1.0, 0.82, 0.5), lit * 0.9);
    }
    // Haze near the ground.
    color = mix(color, uHorizon, smoothstep(0.0, -0.08, h) * 0.6);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const { depth, wallThickness: t, window: win } = ROOM;

/** Sky seen through the back-wall window; follows the time of day. */
export function WindowSky() {
  const material = useDisposable(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uCity: { value: new THREE.Color() },
          uDisc: { value: new THREE.Color() },
          uSunDir: { value: new THREE.Vector3(0, 0.4, -1).normalize() },
          uDiscSize: { value: 0.05 },
          uStars: { value: 0 },
          uCityLights: { value: 0 },
          uTime: { value: 0 },
        },
      }),
  );

  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const u = (mesh.current.material as THREE.ShaderMaterial).uniforms;
    u.uTop.value.copy(ambience.skyTop);
    u.uHorizon.value.copy(ambience.skyHorizon);
    u.uCity.value.copy(ambience.skyCity);
    u.uDisc.value.copy(ambience.skyDisc);
    u.uSunDir.value.copy(ambience.sunPosition).normalize();
    u.uDiscSize.value = ambience.discSize;
    u.uStars.value = ambience.stars;
    u.uCityLights.value = ambience.cityLights;
    u.uTime.value = clock.elapsedTime;
  });

  // Just outside the wall, facing into the room, a touch bigger than the opening.
  const outside = -depth / 2 - t - 0.02;
  return (
    <mesh ref={mesh} position={[(win.x0 + win.x1) / 2, (win.y0 + win.y1) / 2, outside]} material={material} raycast={() => null}>
      <planeGeometry args={[win.x1 - win.x0 + 0.1, win.y1 - win.y0 + 0.1]} />
    </mesh>
  );
}

