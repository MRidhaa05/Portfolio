"use client";

import { Html } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useState } from "react";
import * as THREE from "three";
import { SHELF } from "@/modules/assets";
import { projects, type Project } from "@/modules/portfolio";
import { createCanvasTexture, isTap, useDisposable, useHoverCursor } from "@/shared/three";
import { roomLayout } from "../config/layout";
import { useProgressStore } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";

const SHELF_ID = "bookshelf";
const item = roomLayout.find((i) => i.id === SHELF_ID);
/** Cover colours for project books (and, darker, the filler books). */
const COVERS = ["#2f4b6e", "#7a2f2f", "#2f6150", "#6b4f8a", "#a06a2c", "#3d3d46"];
const SPINE_DEPTH = SHELF.depth - 0.07;

/** A spine label: the title running up the spine, as on a real book. */
function createSpine(title: string, color: string) {
  return createCanvasTexture(64, 512, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 64, 512);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(0, 30, 64, 3);
    ctx.fillRect(0, 479, 64, 3);
    ctx.save();
    ctx.translate(40, 470);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#f3ede2";
    ctx.font = "600 26px Georgia, serif";
    ctx.fillText(title.length > 26 ? `${title.slice(0, 25)}…` : title, 0, 0, 420);
    ctx.restore();
  });
}

/** Deterministic "random" (so the filler books look the same every visit). */
const rand = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Filler books for the other shelves: varied heights, widths and colours, a few leaning. */
function fillerBooks() {
  const books: { x: number; y: number; w: number; h: number; color: string; lean: number }[] = [];
  const inner = SHELF.width - SHELF.board * 2 - 0.04;
  [0, 1, 3].forEach((level, l) => {
    let x = -inner / 2;
    const end = level === 3 ? inner * 0.1 : inner / 2; // the top shelf is half full
    for (let i = 0; x < end - 0.05; i++) {
      const n = l * 50 + i;
      const w = 0.025 + rand(n) * 0.03;
      const h = 0.2 + rand(n + 7) * 0.12;
      books.push({ x: x + w / 2, y: SHELF.levels[level], w, h, color: COVERS[Math.floor(rand(n + 3) * COVERS.length)], lean: 0 });
      x += w + 0.002;
    }
    const last = books[books.length - 1];
    if (last) last.lean = 0.25; // the last one leans on its neighbour
  });
  return books;
}

const FILLERS = fillerBooks();

function ProjectBook({ project, index, x, active, onOpen }: { project: Project; index: number; x: number; active: boolean; onOpen: (p: Project) => void }) {
  const color = COVERS[index % COVERS.length];
  const spine = useDisposable(() => createSpine(project.title, color));
  const { hovered, handlers } = useHoverCursor(active);
  const w = 0.05;
  const h = 0.3;
  const open = (event: ThreeEvent<MouseEvent>) => {
    if (!active || !isTap(event)) return;
    event.stopPropagation();
    onOpen(project);
  };
  return (
    <group position={[x, SHELF.levels[2] + h / 2, SHELF.depth / 2 + 0.03 + (hovered ? 0.05 : 0)]} onClick={open} {...handlers}>
      <mesh castShadow>
        <boxGeometry args={[w, h, SPINE_DEPTH]} />
        <meshStandardMaterial attach="material-0" color={color} roughness={0.6} />
        <meshStandardMaterial attach="material-1" color={color} roughness={0.6} />
        <meshStandardMaterial attach="material-2" color="#efe7d6" roughness={0.9} />
        <meshStandardMaterial attach="material-3" color="#efe7d6" roughness={0.9} />
        <meshStandardMaterial attach="material-4" map={spine} roughness={0.5} />
        <meshStandardMaterial attach="material-5" color={color} roughness={0.6} />
      </mesh>
      {hovered && (
        <Html position={[0, h / 2 + 0.06, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div className="rounded-xl bg-neutral-900/85 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-lg">{project.title} · click to open</div>
        </Html>
      )}
    </group>
  );
}

function ProjectCard({ project, onClose }: { project: Project; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation(); // close the card, not the close-up behind it
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  const link = "rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700";
  return (
    <div className="pointer-events-auto fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label={project.title} className="relative w-full max-w-lg rounded-2xl bg-[#f6f4f0] p-7 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">Project</p>
        <h3 className="mt-1 text-2xl font-semibold text-neutral-900">{project.title}</h3>
        <p className="mt-3 leading-relaxed text-neutral-700">{project.summary}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.tech.map((t) => (
            <span key={t} className="rounded-full border border-neutral-300 bg-white px-2.5 py-0.5 text-xs text-neutral-700">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {project.url && (
            <a className={link} href={project.url} target="_blank" rel="noreferrer">
              Live site ↗
            </a>
          )}
          {project.repo && (
            <a className={link} href={project.repo} target="_blank" rel="noreferrer">
              Code ↗
            </a>
          )}
          <a className="rounded-full px-4 py-2 text-sm font-medium text-neutral-700 ring-1 ring-neutral-300 hover:bg-white" href="/portfolio#projects">
            All projects →
          </a>
        </div>
        <button type="button" aria-label="Close" onClick={onClose} className="absolute top-3 right-3 grid h-8 w-8 place-items-center rounded-full text-neutral-600 hover:bg-black/5">
          ✕
        </button>
      </div>
    </div>
  );
}

/**
 * Your projects as books on the bookshelf (one per project in the portfolio
 * content, on the middle shelf, with their titles on the spines), plus filler books.
 * Focus the shelf, then click a project book: it slides out and its card opens.
 */
export function ProjectBooks() {
  const active = useRoomStore((s) => s.focusedId === SHELF_ID && s.entering === null);
  const [open, setOpen] = useState<Project | null>(null);
  const fillerGeometry = useDisposable(() => new THREE.BoxGeometry(1, 1, SPINE_DEPTH));
  const openBook = (project: Project) => {
    setOpen(project);
    useProgressStore.getState().record("open-project");
  };
  if (!item) return null;

  const start = -((projects.length - 1) * 0.056) / 2;
  return (
    <group position={item.position} rotation={item.rotation ?? [0, 0, 0]}>
      {projects.map((project, i) => (
        <ProjectBook key={project.title} project={project} index={i} x={start + i * 0.056} active={active} onOpen={openBook} />
      ))}
      {FILLERS.map((b, i) => (
        <mesh
          key={i}
          geometry={fillerGeometry}
          scale={[b.w, b.h, 1]}
          position={[b.x, b.y + b.h / 2, SHELF.depth / 2 + 0.03]}
          rotation-z={b.lean}
          castShadow
        >
          <meshStandardMaterial color={b.color} roughness={0.7} />
        </mesh>
      ))}
      {open && active && (
        <Html fullscreen zIndexRange={[60, 50]}>
          <ProjectCard project={open} onClose={() => setOpen(null)} />
        </Html>
      )}
    </group>
  );
}
