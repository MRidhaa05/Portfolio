"use client";

import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createBook, SHELF } from "@/modules/assets";
import { isTap, useDisposable, useHoverCursor } from "@/shared/three";
import { roomLayout } from "../../config/layout";
import { SHELF_LABELS } from "../../content/bookshelf";
import { printShelf, type ShelfPrint } from "../../lib/paintShelf";
import { planShelves, type PlacedBook, type ShelfPlan } from "../../lib/shelfLayout";
import { useRoomStore } from "../../model/room.store";
import { useShelfStore } from "../../model/shelf.store";
import { openShelfBook, SHELF_ID, shelves } from "./books";

const item = roomLayout.find((i) => i.id === SHELF_ID);
/** How far a book comes out of the shelf when you point at it, and when you take it (metres). */
const PEEK = 0.035;
const TAKEN = 0.15;
const LEAN = -0.13;
const PLATE = { width: 0.17, height: 0.0227 };

/** Untitled books and the name plates: nothing to click, so all one mesh. */
function createFixed({ fillers }: ShelfPlan, print: ShelfPrint) {
  const parts: THREE.BufferGeometry[] = fillers.map(({ size, position, flat, tone }) => {
    const cloth = print.fillers[Math.floor(tone * print.fillers.length)];
    const book = createBook({ size, spine: cloth, cover: cloth, cloth, pages: print.pages });
    // Lying down: spine still to the room, resting on its back cover.
    if (flat) book.translate(0, -size[1] / 2, 0).rotateZ(Math.PI / 2).translate(0, size[0] / 2, 0);
    return book.translate(...position);
  });
  const levels = [...SHELF.levels].reverse();
  print.plates.forEach((r, i) => {
    const plate = new THREE.PlaneGeometry(PLATE.width, PLATE.height).toNonIndexed();
    const { uv } = plate.attributes;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, r.u0 + (r.u1 - r.u0) * uv.getX(k), r.v0 + (r.v1 - r.v0) * uv.getY(k));
    parts.push(plate.translate(0, levels[i] - SHELF.lip / 2, SHELF.front + 0.0015));
  });
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Brass: the bookends, and the little stands behind the books that face the room. */
function createStands({ books, bookends }: ShelfPlan) {
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  for (const [x, y] of bookends) {
    box(0.003, 0.14, 0.1, x + 0.0025, y + 0.07, 0.2);
    box(0.07, 0.002, 0.1, x + 0.036, y + 0.001, 0.2);
  }
  for (const { faceOut, position: [x, y, z], size } of books) {
    if (!faceOut) continue;
    for (const side of [-1, 1]) {
      box(0.006, 0.004, 0.09, x + side * size[2] * 0.28, y + 0.002, z - 0.012);
      box(0.006, 0.014, 0.004, x + side * size[2] * 0.28, y + 0.007, z + size[0] / 2 + 0.003);
    }
  }
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

function Book({ placed, print, material, active }: { placed: PlacedBook; print: ShelfPrint; material: THREE.Material; active: boolean }) {
  const { book, size, position, faceOut } = placed;
  const geometry = useDisposable(() => createBook({ size, ...print.books.get(book.id)!, pages: print.pages }));
  const taken = useShelfStore((s) => s.openId === book.id);
  const { hovered, handlers } = useHoverCursor(active);
  const moving = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const group = moving.current;
    if (!group) return;
    const out = taken ? TAKEN : hovered ? PEEK : 0;
    group.position.z = THREE.MathUtils.damp(group.position.z, out, 9, delta);
    group.position.y = THREE.MathUtils.damp(group.position.y, taken ? 0.02 : 0, 9, delta);
  });

  const click = (event: ThreeEvent<MouseEvent>) => {
    if (!active || !isTap(event)) return;
    event.stopPropagation();
    openShelfBook(book);
  };
  return (
    <group position={position} onClick={click} {...handlers}>
      <group ref={moving}>
        {/* Facing the room, it stands on its bottom edge and leans back a little. */}
        <group rotation-x={faceOut ? LEAN : 0} position-y={faceOut ? 0.006 : 0}>
          <mesh geometry={geometry} material={material} rotation-y={faceOut ? -Math.PI / 2 : 0} castShadow receiveShadow />
        </group>
        {hovered && !taken && (
          <Html position={[0, size[1] + 0.04, size[2] / 2]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
            <div className="rounded-xl bg-neutral-900/85 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-lg">{book.title} · click to read</div>
          </Html>
        )}
      </group>
    </group>
  );
}

/**
 * The books on the bookshelf: you and your projects on top, favourite books and anime
 * below. Focus the shelf, then click a book: it slides out and opens (see BookReader).
 */
export function ShelfBooks() {
  const active = useRoomStore((s) => s.focusedId === SHELF_ID && s.entering === null);
  const reading = useShelfStore((s) => s.openId !== null);
  const shelf = useDisposable(() => {
    const plan = planShelves(shelves);
    const print = printShelf(plan.books, SHELF_LABELS);
    // Brighter than the print: no lamp reaches inside the shelves.
    const material = new THREE.MeshStandardMaterial({ map: print.texture, color: new THREE.Color(1.5, 1.45, 1.35), emissive: "#120e0a", roughness: 0.6 });
    const fixed = createFixed(plan, print);
    const stands = createStands(plan);
    return { plan, print, material, fixed, stands, dispose: () => [print.texture, material, fixed, stands].forEach((r) => r.dispose()) };
  });

  // Walking away puts the book back.
  useEffect(() => {
    if (!active) useShelfStore.getState().close();
  }, [active]);

  if (!item) return null;
  return (
    <group position={item.position} rotation={item.rotation ?? [0, 0, 0]}>
      {shelf.plan.books.map((placed) => (
        <Book key={placed.book.id} placed={placed} print={shelf.print} material={shelf.material} active={active && !reading} />
      ))}
      <mesh geometry={shelf.fixed} material={shelf.material} castShadow receiveShadow />
      <mesh geometry={shelf.stands} castShadow>
        <meshStandardMaterial color="#b08d4a" roughness={0.3} metalness={0.85} />
      </mesh>
    </group>
  );
}
