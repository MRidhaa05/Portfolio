"use client";

import { Html, RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { createCanvasTexture, isTap, useDisposable, useHoverCursor } from "@/shared/three";
import { DIARY, DIARY_TITLE } from "../content/diary";
import { DESK } from "../lib/dimensions";

/** Where things sit on the desk top (desk space, metres; +z towards the chair). */
const CONTROLLER = { x: -0.69, z: -0.25, turn: 0.45 } as const;
const NOTEBOOK = { x: -0.7, z: 0.16, turn: 0.18, width: 0.15, length: 0.21, thickness: 0.014 } as const;

/** Black diary cover: a thin silver frame and the title in a gothic serif. */
function createCoverTexture() {
  return createCanvasTexture(300, 420, (ctx) => {
    ctx.fillStyle = "#0b0b0d";
    ctx.fillRect(0, 0, 300, 420);
    ctx.strokeStyle = "#8d8f96";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 264, 384);
    ctx.fillStyle = "#e9e6e1";
    ctx.textAlign = "center";
    ctx.font = "italic 700 46px 'Old English Text MT', 'UnifrakturMaguntia', Georgia, serif";
    ctx.fillText(DIARY_TITLE, 150, 120);
    ctx.fillStyle = "#8d8f96";
    ctx.fillRect(110, 140, 80, 1.5);
  });
}

/** A modern two-tone gamepad (own design) resting on a charging stand. Origin on the desk top. */
function GameController() {
  const white = <meshStandardMaterial color="#eef0f3" roughness={0.45} />;
  const black = <meshStandardMaterial color="#17181c" roughness={0.5} />;
  return (
    <group position={[CONTROLLER.x, DESK.height, CONTROLLER.z]} rotation-y={CONTROLLER.turn}>
      {/* Charging stand: weighted base and a cradle, with a small status light */}
      <RoundedBox args={[0.13, 0.014, 0.09]} radius={0.006} position-y={0.007} castShadow receiveShadow>
        {black}
      </RoundedBox>
      <RoundedBox args={[0.1, 0.04, 0.02]} radius={0.006} position={[0, 0.03, -0.02]} rotation-x={-0.25} castShadow>
        {black}
      </RoundedBox>
      <mesh position={[0, 0.0145, 0.035]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.003, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      {/* The controller, leaning back in the cradle */}
      <group position={[0, 0.058, 0.002]} rotation-x={-1.05}>
        {/* Body and the two grips */}
        <RoundedBox args={[0.11, 0.055, 0.032]} radius={0.014} smoothness={4} castShadow>
          {white}
        </RoundedBox>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.047, -0.03, -0.002]} rotation-z={s * 0.32} scale={[1, 1.5, 0.95]} castShadow>
            <sphereGeometry args={[0.019, 16, 12]} />
            {white}
          </mesh>
        ))}
        {/* Black face plate with a touch panel and a light strip around it */}
        <RoundedBox args={[0.06, 0.03, 0.004]} radius={0.003} position={[0, 0.008, 0.016]}>
          {black}
        </RoundedBox>
        <mesh position={[0, 0.0235, 0.0165]}>
          <boxGeometry args={[0.05, 0.0018, 0.001]} />
          <meshBasicMaterial color="#5aa9ff" toneMapped={false} />
        </mesh>
        {/* Thumbsticks */}
        {[-0.017, 0.017].map((x) => (
          <group key={x} position={[x, -0.014, 0.016]}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.0075, 0.0085, 0.008, 18]} />
              {black}
            </mesh>
            <mesh position-z={0.0045} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.009, 0.009, 0.002, 18]} />
              {black}
            </mesh>
          </group>
        ))}
        {/* D-pad (left) and four face buttons (right) */}
        <group position={[-0.039, 0.006, 0.0165]}>
          <mesh>
            <boxGeometry args={[0.016, 0.0055, 0.003]} />
            {black}
          </mesh>
          <mesh>
            <boxGeometry args={[0.0055, 0.016, 0.003]} />
            {black}
          </mesh>
        </group>
        {[
          [0, 0.0065],
          [0.0065, 0],
          [0, -0.0065],
          [-0.0065, 0],
        ].map(([dx, dy], i) => (
          <mesh key={i} position={[0.039 + dx, 0.006 + dy, 0.0165]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.0028, 0.0028, 0.003, 14]} />
            {black}
          </mesh>
        ))}
        {/* Shoulder buttons */}
        {[-0.035, 0.035].map((x) => (
          <RoundedBox key={x} args={[0.024, 0.006, 0.014]} radius={0.002} position={[x, 0.029, -0.004]}>
            {black}
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}

/** The open diary: a two-page spread per two entries, page turns, Esc / ✕ to close. */
function DiaryReader({ onClose }: { onClose: () => void }) {
  const [spread, setSpread] = useState(0);
  const spreads = Math.ceil(DIARY.length / 2);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation(); // close the diary, not the close-up behind it
        onClose();
      } else if (event.key === "ArrowRight") setSpread((s) => Math.min(spreads - 1, s + 1));
      else if (event.key === "ArrowLeft") setSpread((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, spreads]);

  const page = (i: number) => {
    const entry = DIARY[i];
    return (
      <div className="flex-1 bg-[#f4efe4] px-7 py-8 text-neutral-800" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 27px, #d9d1c2 27px 28px)" }}>
        {entry && (
          <>
            <p className="text-xs tracking-wide text-neutral-500">{entry.date}</p>
            <h3 className="mt-1 font-serif text-xl font-semibold italic">{entry.title}</h3>
            <p className="mt-3 font-serif text-[15px] leading-7">{entry.body}</p>
          </>
        )}
        <p className="mt-6 text-right text-xs text-neutral-400">{i + 1}</p>
      </div>
    );
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="relative w-full max-w-3xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={DIARY_TITLE}>
        <div className="flex gap-0 overflow-hidden rounded-lg border-[10px] border-[#0b0b0d] shadow-2xl">
          {page(spread * 2)}
          <div className="w-px bg-neutral-400/60" />
          {page(spread * 2 + 1)}
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-white">
          <button type="button" className="rounded-full bg-white/15 px-4 py-1.5 disabled:opacity-30" disabled={spread === 0} onClick={() => setSpread((s) => s - 1)}>
            ← Previous
          </button>
          <span className="text-white/70">
            {spread + 1} / {spreads}
          </span>
          <button type="button" className="rounded-full bg-white/15 px-4 py-1.5 disabled:opacity-30" disabled={spread >= spreads - 1} onClick={() => setSpread((s) => s + 1)}>
            Next →
          </button>
        </div>
        <button type="button" aria-label="Close" className="absolute -top-3 -right-3 grid h-8 w-8 place-items-center rounded-full bg-white text-neutral-900 shadow" onClick={onClose}>
          ✕
        </button>
      </div>
    </div>
  );
}

/** The black diary on the desk: while the desk is in focus, click it to read it. */
function Diary({ active }: { active: boolean }) {
  const cover = useDisposable(createCoverTexture);
  const [open, setOpen] = useState(false);
  const { hovered, handlers } = useHoverCursor(active && !open);
  const read = (event: ThreeEvent<MouseEvent>) => {
    if (!active || !isTap(event)) return;
    event.stopPropagation();
    setOpen(true);
  };
  const { width, length, thickness } = NOTEBOOK;
  return (
    <group position={[NOTEBOOK.x, DESK.height, NOTEBOOK.z]} rotation-y={NOTEBOOK.turn}>
      <group onClick={read} {...handlers}>
        <RoundedBox args={[width, thickness, length]} radius={0.002} position-y={thickness / 2} castShadow receiveShadow>
          <meshStandardMaterial color="#0d0d0f" roughness={0.55} />
        </RoundedBox>
        {/* Page block showing at the edges */}
        <mesh position={[0.002, thickness / 2, 0]}>
          <boxGeometry args={[width - 0.002, thickness - 0.004, length - 0.006]} />
          <meshStandardMaterial color="#efe8da" roughness={0.9} />
        </mesh>
        <mesh position-y={thickness + 0.0004} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[width - 0.004, length - 0.004]} />
          <meshStandardMaterial map={cover} roughness={0.5} color={hovered ? "#ffffff" : "#d6d6d6"} />
        </mesh>
      </group>
      {hovered && (
        <Html position={[0, 0.08, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div className="rounded-xl bg-neutral-900/85 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-lg">My diary · click to read</div>
        </Html>
      )}
      {open && (
        <Html fullscreen zIndexRange={[60, 50]}>
          <DiaryReader onClose={() => setOpen(false)} />
        </Html>
      )}
    </group>
  );
}

/** Things on the desk top besides the monitor and keyboard: the gamepad on its stand and the diary. */
export function DeskExtras({ active = false }: { active?: boolean }) {
  return (
    <>
      <GameController />
      <Diary active={active} />
    </>
  );
}
