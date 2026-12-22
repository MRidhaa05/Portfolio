"use client";

import { Html } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { Asset, getAsset, type AssetAction } from "@/modules/assets";
import { creditLine } from "@/shared/config";
import { isTap, useHoverCursor } from "@/shared/three";
import { useRef, useState } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { measureMeshes, setMeasured } from "../lib/bounds";
import type { PlacedItem as PlacedItemData } from "../model/types";
import { useRoomStore } from "../model/room.store";

/**
 * Puts one catalogue asset into the room and makes it focusable:
 * hover shows a label, click (or E in first person) flies the camera to the
 * asset's viewpoint and hands interaction over to the asset (`active`).
 */
export function PlacedItem({ item }: { item: PlacedItemData }) {
  const definition = getAsset(item.asset);
  const focusable = definition.focusable !== false;
  const focusedId = useRoomStore((s) => s.focusedId);
  const firstPerson = useRoomStore((s) => s.mode === "firstPerson");
  const focus = useRoomStore((s) => s.focus);
  const setAvatarReach = useRoomStore((s) => s.setAvatarReach);
  const active = focusedId === item.id;

  const enter = useRoomStore((s) => s.enter);
  // Requests from the asset: open a page through a screen, or have your avatar's hand
  // take an object and follow it (e.g. a chess piece).
  const handleAction = (action: AssetAction) => {
    if (action.type === "open") {
      enter(action.href, action.object);
      return;
    }
    const { object, gripHeight, start, reachTime, carryTime, releaseTime } = action;
    setAvatarReach({
      start,
      reachTime,
      carryTime,
      releaseTime,
      target: (out) => {
        if (!object.parent) return false;
        object.getWorldPosition(out);
        out.y += gripHeight;
        return true;
      },
    });
  };
  const idle = !active && focusedId === null && !firstPerson;

  // Measure the item's real shape (per-mesh boxes) once its models have finished loading:
  // re-check every half second until the mesh count stops changing, then record it.
  const root = useRef<THREE.Group>(null);
  const settle = useRef({ next: 0, count: -1, stable: 0, done: false });
  useFrame(({ clock }) => {
    const s = settle.current;
    if (s.done || !root.current || active || clock.elapsedTime < s.next) return;
    s.next = clock.elapsedTime + 0.5;
    let count = 0;
    root.current.traverseVisible((n) => {
      if ((n as THREE.Mesh).isMesh) count++;
    });
    s.stable = count === s.count && count > 0 ? s.stable + 1 : 0;
    s.count = count;
    if (s.stable >= 3) {
      s.done = true;
      setMeasured(item.id, measureMeshes(root.current));
    }
  });
  const { hovered, handlers } = useHoverCursor(focusable && idle);
  // Decoration with a credited model shows its name and author on hover too (no click).
  const credit = creditLine(definition.credit);
  const [peek, setPeek] = useState(false);
  const peekHandlers = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      setPeek(true);
    },
    onPointerOut: () => setPeek(false),
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!focusable || active || firstPerson || !isTap(event)) return;
    event.stopPropagation();
    focus(item.id);
  };

  return (
    <group name={`item:${item.id}`}
      ref={root}
      position={item.position}
      rotation={item.rotation}
      scale={item.scale ?? 1}
      onClick={handleClick}
      {...(focusable ? handlers : credit ? peekHandlers : {})}
    >
      <Asset id={item.asset} active={active} options={item.options} onAction={active ? handleAction : undefined} />
      {(hovered || (peek && idle && !focusable)) && (
        <Html position={[0, definition.size[1] + 0.08, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div className="max-w-xs rounded-xl bg-neutral-900/85 px-3 py-1.5 text-center text-white shadow-lg">
            <p className="text-xs font-semibold whitespace-nowrap">{item.label ?? definition.name}</p>
            {focusable && definition.action && !item.label && (
              <p className="text-[11px] whitespace-nowrap text-white/80">Click: {definition.action}</p>
            )}
            {credit && <p className="mt-0.5 text-[9.5px] leading-tight whitespace-nowrap text-white/45">{credit}</p>}
          </div>
        </Html>
      )}
    </group>
  );
}
