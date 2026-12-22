"use client";

import { RoundedBox, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createWoodTexture, palette, useDisposable } from "@/shared/three";
import { MODELS } from "../../../lib/models";
import type { AssetProps } from "../../../model/types";

/** Wardrobe size (metres). Origin = floor, centre; doors face +Z, back against the wall. */
export const WARDROBE = { width: 2, height: 2.2, depth: 0.6 } as const;
const SHIRTS = ["#1c1c1e", "#f2f0ec", "#e4d9c4", "#3a4d86", "#4b8a5e", "#9a3346", "#8d9096", "#9ec9e6"];

/** T-shirt silhouette (metres, collar at the origin), extruded into a soft flat shirt. */
function createShirtGeometry() {
  const half: [number, number][] = [
    [0.055, 0],
    [0.14, -0.025],
    [0.215, -0.11],
    [0.17, -0.19],
    [0.13, -0.15],
    [0.135, -0.6],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(-half[0][0], half[0][1]);
  // Collar dip, then down the right side and back up the left.
  shape.quadraticCurveTo(0, -0.05, half[0][0], half[0][1]);
  for (const [x, y] of half.slice(1)) shape.lineTo(x, y);
  shape.quadraticCurveTo(0, -0.615, -half[5][0], half[5][1]);
  for (const [x, y] of [...half.slice(1, 5)].reverse()) shape.lineTo(-x, y);
  shape.lineTo(-half[0][0], half[0][1]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -0.01);
  return g;
}

/** A shirt on a hanger, hanging sideways from the rail (origin at the hook). */
function HangingShirt({ x, color, geometry }: { x: number; color: string; geometry: THREE.BufferGeometry }) {
  return (
    <group position-x={x} rotation-y={Math.PI / 2}>
      <mesh position-y={-0.03} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.012, 0.003, 6, 12, Math.PI]} />
        <meshStandardMaterial color={palette.metal} metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position-y={-0.065} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.006, 0.006, 0.4, 8]} />
        <meshStandardMaterial color="#c9a77c" roughness={0.6} />
      </mesh>
      <mesh geometry={geometry} position-y={-0.06} castShadow>
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
    </group>
  );
}

/** Wood-grain UVs in metres, projected from whichever side each face points to. */
function boxProjectUVs(g: THREE.BufferGeometry) {
  const geo = g.index ? g.toNonIndexed() : g;
  geo.computeVertexNormals();
  const pos = geo.getAttribute("position");
  const nrm = geo.getAttribute("normal");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nrm.getX(i));
    const ay = Math.abs(nrm.getY(i));
    const az = Math.abs(nrm.getZ(i));
    // Grain runs vertically on fronts and sides, front-to-back on tops and shelves.
    const [u, v] = ax >= ay && ax >= az ? [pos.getZ(i), pos.getY(i)] : ay >= az ? [pos.getX(i), pos.getZ(i)] : [pos.getX(i), pos.getY(i)];
    uv[i * 2] = u * 0.9;
    uv[i * 2 + 1] = v * 0.45;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

// --- The closet model ------------------------------------------------------------
// Its body is 558 × 358 × 147 units with both doors swung right open to the sides.
// We bake it to the wardrobe's size in metres, swing the doors shut about their
// hinges, then hang them on real hinges.
const FILE = `${MODELS}/closet.glb`;
const BODY = { minX: -279.875, maxX: 277.875, minY: -179.875, maxY: 177.875, minZ: -14.5, maxZ: 132.5 };
const HINGE = { left: -274.5, right: 272 }; // hinge lines that fold each door shut…
const HINGE_Z = 151.9; // …so it closes flush against the front (z 132.5)

function bake(geometry: THREE.BufferGeometry, hingeX?: number) {
  const g = geometry.clone();
  if (hingeX !== undefined) {
    // Swing the door 180° about its hinge (x = hingeX, z = HINGE_Z): shut, outside facing out.
    g.applyMatrix4(new THREE.Matrix4().makeTranslation(2 * hingeX, 0, 2 * HINGE_Z).multiply(new THREE.Matrix4().makeScale(-1, 1, -1)));
  }
  const { width: W, height: H, depth: D } = WARDROBE;
  const sx = W / (BODY.maxX - BODY.minX);
  const sy = H / (BODY.maxY - BODY.minY);
  const sz = D / (BODY.maxZ - BODY.minZ);
  g.applyMatrix4(
    new THREE.Matrix4()
      .makeScale(sx, sy, sz)
      .multiply(new THREE.Matrix4().makeTranslation(-(BODY.minX + BODY.maxX) / 2, -BODY.minY, -(BODY.minZ + BODY.maxZ) / 2)),
  );
  const out = boxProjectUVs(g);
  if (out !== g) g.dispose();
  out.computeBoundingBox();
  return out;
}

function meshGeometry(scene: THREE.Object3D, name: string) {
  const node = scene.getObjectByName(name);
  let geometry: THREE.BufferGeometry | null = null;
  node?.traverse((child) => {
    if (!geometry && (child as THREE.Mesh).isMesh) geometry = (child as THREE.Mesh).geometry;
  });
  return geometry as THREE.BufferGeometry | null;
}

/**
 * Wardrobe (downloaded closet model, finished in oak) with two doors and shirts on
 * rails inside. The doors swing open while it is focused (where you pick an outfit).
 */
export function Wardrobe(props: AssetProps) {
  return (
    <Suspense fallback={null}>
      <WardrobeModel {...props} />
    </Suspense>
  );
}

function WardrobeModel({ active = false }: AssetProps) {
  const { scene } = useGLTF(FILE, false);
  // Walnut outside, pale oak inside.
  const walnut = useDisposable(() => {
    const t = createWoodTexture({ base: "#6e4b34", grain: "#4a2f1f", seed: 41, density: 26 });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
  const oak = useDisposable(() => createWoodTexture({ base: palette.lightWood, grain: palette.lightWoodGrain, seed: 42, density: 22 }));
  const shirt = useDisposable(createShirtGeometry);
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const glow = useRef<THREE.PointLight>(null);
  const parts = useMemo(() => {
    const body = meshGeometry(scene, "Closet");
    const leftDoor = meshGeometry(scene, "Door1");
    const rightDoor = meshGeometry(scene, "Door");
    if (!body || !leftDoor || !rightDoor) return null;
    const left = bake(leftDoor, HINGE.left);
    const right = bake(rightDoor, HINGE.right);
    // (Copies: translate() below recomputes the geometry's own bounding box.)
    const lb = left.boundingBox!.clone();
    const rb = right.boundingBox!.clone();
    // Each door hangs on a pivot at its outer back edge.
    left.translate(-lb.min.x, 0, -lb.min.z);
    right.translate(-rb.max.x, 0, -rb.min.z);
    return {
      body: bake(body),
      left,
      right,
      leftPivot: [lb.min.x, 0, lb.min.z] as const,
      rightPivot: [rb.max.x, 0, rb.min.z] as const,
    };
  }, [scene]);
  useEffect(() => {
    if (!parts) return;
    return () => [parts.body, parts.left, parts.right].forEach((g) => g.dispose());
  }, [parts]);

  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const { width: W, height: H } = WARDROBE;

  useFrame((_, delta) => {
    const target = active ? 1.75 : 0;
    const k = 1 - Math.exp(-4 * delta);
    if (left.current) left.current.rotation.y += (-target - left.current.rotation.y) * k;
    if (right.current) right.current.rotation.y += (target - right.current.rotation.y) * k;
    // The interior light fades up as the doors open.
    const open = left.current ? Math.min(1, -left.current.rotation.y / 1.2) : 0;
    if (led.current) led.current.emissiveIntensity = 0.2 + open * 2.2;
    if (glow.current) glow.current.intensity = open * 1.4;
  });

  if (!parts) return null;
  const wood = <meshStandardMaterial map={walnut} roughness={0.42} envMapIntensity={0.9} />;
  // Slim black bar handles near where the doors meet.
  const handle = (x: number) => (
    <group position={[x, H * 0.5, 0.15]}>
      <RoundedBox args={[0.014, 0.62, 0.014]} radius={0.006} position-z={0.022} castShadow>
        <meshStandardMaterial color="#141518" roughness={0.3} metalness={0.8} />
      </RoundedBox>
      {[-0.29, 0.29].map((y) => (
        <mesh key={y} position={[0, y, 0.011]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.005, 0.005, 0.022, 8]} />
          <meshStandardMaterial color="#141518" roughness={0.3} metalness={0.8} />
        </mesh>
      ))}
    </group>
  );
  // Hanging rails in the two tall side sections (the middle one has shelves).
  const rails = [-0.66 * (W / 2), 0.66 * (W / 2)];
  const railY = H - 0.32;
  return (
    <group>
      <mesh geometry={parts.body} castShadow receiveShadow>
        {wood}
      </mesh>
      {/* Pale oak lining at the back, and a warm LED strip under the top that lights up when open */}
      <mesh position={[0, H / 2, -WARDROBE.depth / 2 + 0.035]}>
        <planeGeometry args={[W - 0.08, H - 0.2]} />
        <meshStandardMaterial map={oak} roughness={0.7} />
      </mesh>
      <mesh position={[0, H - 0.075, 0.2]}>
        <boxGeometry args={[W - 0.12, 0.008, 0.012]} />
        <meshStandardMaterial ref={led} color="#fff1d6" emissive="#ffd9a0" emissiveIntensity={0.2} toneMapped={false} />
      </mesh>
      <pointLight ref={glow} position={[0, H - 0.3, 0.1]} intensity={0} distance={2.2} decay={2} color="#ffdcae" />
      {rails.map((x, side) => (
        <group key={x} position={[x, railY, 0]}>
          <mesh rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.011, 0.011, W * 0.3, 10]} />
            <meshStandardMaterial color="#b8bcc4" metalness={0.8} roughness={0.3} />
          </mesh>
          {SHIRTS.slice(side * 4, side * 4 + 4).map((color, i) => (
            <HangingShirt key={color} x={-W * 0.11 + i * W * 0.073} color={color} geometry={shirt} />
          ))}
        </group>
      ))}
      <group ref={left} position={parts.leftPivot}>
        <mesh geometry={parts.left} castShadow receiveShadow>
          {wood}
        </mesh>
        {handle(-parts.leftPivot[0] - 0.07)}
      </group>
      <group ref={right} position={parts.rightPivot}>
        <mesh geometry={parts.right} castShadow receiveShadow>
          {wood}
        </mesh>
        {handle(-parts.rightPivot[0] + 0.07)}
      </group>
    </group>
  );
}

useGLTF.preload(FILE, false);
