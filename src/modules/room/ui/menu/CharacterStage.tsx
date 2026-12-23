"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { AvatarFigure, outfitById, useOutfitStore } from "@/modules/avatar";
import { useMenuStore } from "../../model/menu.store";
import { useProgressStore } from "../../model/progress.store";

/**
 * Your real 3D character in the menu. Its canvas is made once, the first time the menu
 * opens, and lives in this element, which moves into whichever panel shows it: opening
 * the menu again is instant, and it doesn't draw at all while the menu is closed.
 */
let host: HTMLDivElement | null = null;
function getHost() {
  if (!host) {
    host = document.createElement("div");
    host.className = "h-full w-full";
  }
  return host;
}

/** How far it's turned (dragging), and still spinning (radians per second). Shared without re-rendering. */
const turn = { yaw: 0, speed: 0, held: false };
const REST_YAW = -0.22;

/** Mount once next to the menu; draws into the host element. */
export function CharacterStage() {
  const open = useMenuStore((s) => s.phase !== "closed");
  const trying = useMenuStore((s) => s.trying);
  const outfitId = useOutfitStore((s) => s.outfitId);
  const look = useOutfitStore((s) => s.look);
  const mix = useOutfitStore((s) => s.mix);
  const level = useProgressStore((s) => s.level);
  const [wanted, setWanted] = useState(false);
  if (open && !wanted) setWanted(true);
  useEffect(() => {
    if (open) turn.yaw = turn.speed = 0;
  }, [open]);
  if (!wanted) return null;
  return createPortal(
    // `flat`: the clothes keep the exact colours of their swatches. Pointer events go to CharacterView.
    <Canvas flat style={{ pointerEvents: "none" }} frameloop={open ? "always" : "never"} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true }} camera={{ position: [0, 1.02, 5.2], fov: 21.5, near: 0.5, far: 12 }} onCreated={({ camera }) => camera.lookAt(0, 0.9, 0)}>
      <ambientLight intensity={1.5} />
      <directionalLight position={[1.5, 3, 4]} intensity={2.2} />
      <Turntable>
        <AvatarFigure look={trying ? outfitById(trying, mix).look : look} />
      </Turntable>
      <FloorRings />
      <LightSweep on={`${outfitId} ${level}`} />
    </Canvas>,
    getHost(),
  );
}

function Turntable({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!turn.held) {
      turn.yaw += turn.speed * dt;
      turn.speed *= Math.exp(-2.5 * dt);
      // Turns back to face you once it stops spinning.
      if (Math.abs(turn.speed) < 0.4) {
        turn.yaw = Math.atan2(Math.sin(turn.yaw), Math.cos(turn.yaw));
        turn.yaw *= Math.exp(-1.4 * dt);
      }
    }
    if (group.current) group.current.rotation.y = REST_YAW + turn.yaw;
  });
  return <group ref={group}>{children}</group>;
}

/** Thin rings of light the character stands on. */
function FloorRings() {
  const outer = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (outer.current) outer.current.rotation.z = clock.elapsedTime * 0.35;
  });
  const amber = <meshBasicMaterial color="#ff9d1c" transparent opacity={0.85} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />;
  return (
    <group rotation-x={-Math.PI / 2}>
      <mesh>
        <ringGeometry args={[0.4, 0.412, 72]} />
        {amber}
      </mesh>
      <mesh ref={outer}>
        <ringGeometry args={[0.47, 0.5, 72, 1, 0, Math.PI * 1.55]} />
        {amber}
      </mesh>
    </group>
  );
}

/** A band of light that sweeps up the body when you put something on or level up (when `on` changes). */
function LightSweep({ on }: { on: string }) {
  const band = useRef<THREE.Mesh>(null);
  const last = useRef(on);
  const t = useRef(1);
  useFrame((_, delta) => {
    if (last.current !== on) {
      last.current = on;
      t.current = 0;
    }
    t.current = Math.min(1, t.current + Math.min(delta, 0.05) / 0.7);
    const mesh = band.current;
    if (!mesh) return;
    mesh.visible = t.current < 1;
    mesh.position.y = t.current * 1.8;
    (mesh.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - t.current ** 3);
  });
  return (
    <mesh ref={band} visible={false}>
      <cylinderGeometry args={[0.44, 0.44, 0.05, 48, 1, true]} />
      <meshBasicMaterial color="#ffd58a" transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

/** Where the character shows up in a panel. Drag to turn it. */
export function CharacterView({ className = "" }: { className?: string }) {
  const attach = useCallback((element: HTMLDivElement | null) => {
    // (A slot hidden on this screen size leaves the character to the visible one.)
    if (element && element.offsetParent !== null) element.appendChild(getHost());
  }, []);
  const last = useRef({ x: 0, t: 0 });

  const onDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    turn.held = true;
    turn.speed = 0;
    last.current = { x: event.clientX, t: event.timeStamp };
  };
  const onMove = (event: ReactPointerEvent) => {
    if (!turn.held) return;
    const dx = (event.clientX - last.current.x) * 0.012;
    turn.yaw += dx;
    turn.speed = THREE.MathUtils.clamp(dx / Math.max(0.008, (event.timeStamp - last.current.t) / 1000), -9, 9);
    last.current = { x: event.clientX, t: event.timeStamp };
  };
  const onUp = () => {
    turn.held = false;
  };

  return (
    <div
      ref={attach}
      aria-label="Your character. Drag to turn."
      role="img"
      className={`cursor-grab touch-none active:cursor-grabbing ${className}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    />
  );
}
