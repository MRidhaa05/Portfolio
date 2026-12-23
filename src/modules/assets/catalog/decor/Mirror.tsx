"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { useDisposable, useRenderQuality } from "@/shared/three";

/**
 * Full-length leaning floor mirror with a slim black aluminium frame and rounded
 * corners. Origin = floor centre under the mirror, glass facing +Z; it leans back
 * (top towards -Z) so it can rest against a wall.
 */
export const MIRROR = { width: 0.8, height: 1.8, depth: 0.035, lean: 0.105 } as const;

const BORDER = 0.042; // frame face width
const RADIUS = 0.07; // outer corner radius
const FOOT = 0.012; // rubber feet lift it off the floor
const GLASS = { width: MIRROR.width - BORDER * 2, height: MIRROR.height - BORDER * 2 };

// three-vrm's first-person layers: the reflection always shows your whole avatar, head included.
const FIRST_PERSON_ONLY = 9;
const THIRD_PERSON_ONLY = 10;

function roundedRect(width: number, height: number, radius: number, path: THREE.Shape | THREE.Path = new THREE.Shape()) {
  const x = -width / 2;
  const y = -height / 2;
  path.moveTo(x + radius, y);
  path.lineTo(x + width - radius, y);
  path.quadraticCurveTo(x + width, y, x + width, y + radius);
  path.lineTo(x + width, y + height - radius);
  path.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  path.lineTo(x + radius, y + height);
  path.quadraticCurveTo(x, y + height, x, y + height - radius);
  path.lineTo(x, y + radius);
  path.quadraticCurveTo(x, y, x + radius, y);
  return path;
}

/** A rounded-rectangle ring, extruded with soft bevelled edges (the frame profile). */
function ringGeometry(width: number, height: number, radius: number, border: number, depth: number, bevel: number) {
  const shape = roundedRect(width, height, radius) as THREE.Shape;
  shape.holes.push(roundedRect(width - border * 2, height - border * 2, Math.max(0.005, radius - border), new THREE.Path()));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}

const FULL = [1024, 2048] as const;
const LOW = [256, 512] as const;
const NEAR = 3.5; // metres: closer than this you get the full-detail reflection every frame
const glassPosition = new THREE.Vector3();

/**
 * A live reflection draws the whole room a second time. From across the room it's a
 * small rectangle, so far away it renders at a quarter of the resolution and only
 * every third frame; up close it's full resolution every frame.
 */
function throttleReflection(reflector: Reflector) {
  const render = reflector.onBeforeRender.bind(reflector);
  let frame = 0;
  let size: readonly [number, number] = FULL;
  reflector.onBeforeRender = (renderer, scene, camera, ...rest) => {
    const near = camera.position.distanceTo(reflector.getWorldPosition(glassPosition)) < NEAR;
    const want = near ? FULL : LOW;
    frame++;
    if (want !== size) {
      size = want;
      reflector.getRenderTarget().setSize(want[0], want[1]);
    } else if (!near && frame % 3 !== 0) return;
    render(renderer, scene, camera, ...rest);
  };
}

/** A real mirror: the glass reflects the room (and you) in real time. */
export function Mirror() {
  const glass = useMemo(() => {
    const reflector = new Reflector(new THREE.ShapeGeometry(roundedRect(GLASS.width, GLASS.height, RADIUS - BORDER + 0.004) as THREE.Shape, 10), {
      textureWidth: FULL[0],
      textureHeight: FULL[1],
      color: new THREE.Color("#f2f4f5"), // the faintest silver tint of real mirror glass
      clipBias: 0.003,
    });
    const getCamera = reflector.getReflectionCamera.bind(reflector);
    reflector.getReflectionCamera = (camera: THREE.Camera) => {
      const reflection = getCamera(camera);
      reflection.layers.mask = camera.layers.mask;
      reflection.layers.enable(THIRD_PERSON_ONLY);
      reflection.layers.disable(FIRST_PERSON_ONLY);
      return reflection;
    };
    throttleReflection(reflector);
    return reflector;
  }, []);
  useEffect(
    () => () => {
      glass.geometry.dispose();
      glass.dispose();
    },
    [glass],
  );

  // Render the reflection in the same colour space as the main view: linear while the
  // post effects run (they draw into a linear buffer), sRGB once quality drops to no
  // effects. Otherwise every material in the mirror's view needs a second shader
  // program just for the mirror — on slow machines that doubled the shader count.
  const effectsOff = useRenderQuality((q) => q.level === 0);
  useEffect(() => {
    const target = glass.getRenderTarget();
    const colorSpace = effectsOff ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (target.texture.colorSpace === colorSpace) return;
    target.texture.colorSpace = colorSpace;
    target.dispose(); // reallocated with the new format on the next frame
  }, [glass, effectsOff]);

  const frame = useDisposable(() => ringGeometry(MIRROR.width, MIRROR.height, RADIUS, BORDER, MIRROR.depth - 0.008, 0.004));
  // Polished chamfer just inside the frame, where it meets the glass: catches the light.
  // Its outer half hides under the frame's bevel; about 8 mm shows.
  const lip = useDisposable(() => ringGeometry(GLASS.width, GLASS.height, RADIUS - BORDER, 0.012, 0.003, 0.0012));

  const { width, height, depth, lean } = MIRROR;
  const centreY = height / 2;

  return (
    // Pivot on the front edge of the feet and tip the top back against the wall.
    <group rotation-x={-lean}>
      <group position={[0, FOOT, 0]}>
        {/* Frame */}
        <mesh geometry={frame} position={[0, centreY, -depth / 2]} castShadow receiveShadow>
          <meshStandardMaterial color="#1e1f23" roughness={0.38} metalness={0.55} />
        </mesh>
        <mesh geometry={lip} position={[0, centreY, -0.005]}>
          <meshStandardMaterial color="#b9bdc2" roughness={0.15} metalness={0.9} />
        </mesh>
        {/* Glass, set just behind the frame face */}
        <primitive object={glass} position={[0, centreY, -0.008]} />
        {/* Backing board */}
        <RoundedBox args={[width - 0.02, height - 0.02, 0.012]} radius={0.004} position={[0, centreY, -depth + 0.006]} castShadow>
          <meshStandardMaterial color="#232327" roughness={0.85} />
        </RoundedBox>
        {/* Rubber bumpers at the top back, where it rests on the wall */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (width / 2 - 0.12), height - 0.08, -depth - 0.004]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.012, 0.012, 0.008, 16]} />
            <meshStandardMaterial color="#0d0d0f" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {/* Rubber feet */}
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.09, FOOT, depth + 0.01]} radius={0.003} position={[s * (width / 2 - 0.1), FOOT / 2, -depth / 2]} castShadow>
          <meshStandardMaterial color="#0d0d0f" roughness={0.9} />
        </RoundedBox>
      ))}
    </group>
  );
}
