"use client";

import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import { createCanvasTexture, useDisposable } from "@/shared/three";
import { BOARD, createBoardTexture } from "../lib/boardTexture";
import { ACCENT, FINISH } from "./parts";

type V3 = [number, number, number];
const T = 0.0016; // PCB thickness
const top = T / 2; // components sit on the PCB's front face (z)

/** A finned heatsink block (fins run along `axis`). */
function FinnedHeatsink({ position, size, fins = 10, axis = "x" }: { position: V3; size: V3; fins?: number; axis?: "x" | "y" }) {
  const [w, h, d] = size;
  const base = d * 0.35;
  return (
    <group position={position}>
      <RoundedBox args={[w, h, base]} radius={0.0015} position-z={base / 2} castShadow>
        <meshStandardMaterial {...FINISH.heatsink} />
      </RoundedBox>
      {Array.from({ length: fins }, (_, i) => {
        const t = (i + 0.5) / fins - 0.5;
        return axis === "x" ? (
          <mesh key={i} position={[0, t * h, base + (d - base) / 2]} castShadow={i % 3 === 0}>
            <boxGeometry args={[w, (h / fins) * 0.45, d - base]} />
            <meshStandardMaterial {...FINISH.heatsink} />
          </mesh>
        ) : (
          <mesh key={i} position={[t * w, 0, base + (d - base) / 2]} castShadow={i % 3 === 0}>
            <boxGeometry args={[(w / fins) * 0.45, h, d - base]} />
            <meshStandardMaterial {...FINISH.heatsink} />
          </mesh>
        );
      })}
      {/* Machined edge highlight */}
      <mesh position={[0, h / 2 - 0.0008, d + 0.0002]}>
        <boxGeometry args={[w, 0.0016, 0.0006]} />
        <meshStandardMaterial {...FINISH.alu} />
      </mesh>
    </group>
  );
}

/** A connector block with a grid of pin holes (e.g. the 24-pin ATX socket). */
function Connector({ position, size, rows, cols, color = "#0e0e10" }: { position: V3; size: V3; rows: number; cols: number; color?: string }) {
  const [w, h, d] = size;
  return (
    <group position={position}>
      <mesh position-z={d / 2} castShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      {Array.from({ length: rows * cols }, (_, i) => (
        <mesh key={i} position={[((i % cols) + 0.5) / cols * w - w / 2, (Math.floor(i / cols) + 0.5) / rows * h - h / 2, d + 0.0002]}>
          <planeGeometry args={[(w / cols) * 0.55, (h / rows) * 0.55]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
      ))}
    </group>
  );
}

/** Expansion slot (PCIe or DIMM): dark body, a groove, optional steel armour and latch. */
function Slot({ position, length, vertical = false, armour = false, latch = false }: { position: V3; length: number; vertical?: boolean; armour?: boolean; latch?: boolean }) {
  const size: V3 = vertical ? [0.0062, length, 0.009] : [length, 0.0062, 0.009];
  return (
    <group position={position}>
      <mesh position-z={size[2] / 2} castShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={armour ? "#9ea4ad" : "#1b1c20"} roughness={armour ? 0.3 : 0.5} metalness={armour ? 0.9 : 0.1} />
      </mesh>
      <mesh position-z={size[2] + 0.0002}>
        <planeGeometry args={vertical ? [0.0016, length * 0.96] : [length * 0.96, 0.0016]} />
        <meshBasicMaterial color="#030303" />
      </mesh>
      {latch && (
        <mesh position={vertical ? [0, length / 2 + 0.003, 0.006] : [length / 2 + 0.003, 0, 0.006]}>
          <boxGeometry args={vertical ? [0.007, 0.007, 0.011] : [0.007, 0.007, 0.011]} />
          <meshStandardMaterial color="#2a2b30" roughness={0.5} />
        </mesh>
      )}
    </group>
  );
}

/** Electrolytic / solid capacitor. */
function Cap({ position, r = 0.0032, h = 0.008, gold = false }: { position: V3; r?: number; h?: number; gold?: boolean }) {
  return (
    <group position={position}>
      <mesh position-z={h / 2} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[r, r, h, 14]} />
        <meshStandardMaterial {...(gold ? FINISH.gold : FINISH.alu)} />
      </mesh>
      <mesh position-z={h + 0.0001}>
        <circleGeometry args={[r * 0.8, 14]} />
        <meshStandardMaterial color={gold ? "#3a2a12" : "#2d3038"} roughness={0.4} metalness={0.6} />
      </mesh>
    </group>
  );
}

/**
 * The B650 motherboard in detail, built facing +Z (x right, y up, origin = board
 * centre): PCB with traces and silkscreen, AM5 socket frame, finned VRM heatsinks and
 * chokes, rear I/O shroud with an RGB strip, four DIMM slots, an armoured PCIe x16 slot
 * and two smaller ones, M.2 and chipset heatsinks, the 24-pin and 8-pin power sockets,
 * SATA ports, capacitors (gold ones in the audio section), the CMOS battery and headers.
 * `memory` adds two RGB sticks in slots A2/B2.
 */
export function Motherboard({ memory = true }: { memory?: boolean }) {
  const pcb = useDisposable(createBoardTexture);
  const ioLabel = useDisposable(() =>
    createCanvasTexture(128, 32, (ctx) => {
      ctx.fillStyle = "#d6d9de";
      ctx.font = "700 20px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("B650", 64, 17);
    }),
  );
  // Ridged M.2 heatsink top
  const ridges = useMemo(() => Array.from({ length: 14 }, (_, i) => -0.055 + i * 0.0085), []);
  const chokes = useMemo<V3[]>(
    () => [
      ...Array.from({ length: 7 }, (_, i): V3 => [-0.012 + i * 0.0105, 0.116, top]),
      ...Array.from({ length: 6 }, (_, i): V3 => [0.067, 0.09 - i * 0.0105, top]),
    ],
    [],
  );
  const W = BOARD.width;
  const H = BOARD.height;

  return (
    <group>
      {/* PCB */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[W, H, T]} />
        <meshStandardMaterial color="#0d0e10" roughness={0.6} />
      </mesh>
      <mesh position-z={top + 0.0001}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial map={pcb} roughness={0.55} metalness={0.15} />
      </mesh>

      {/* AM5 socket: steel load frame and lever around the CPU (the cooler sits on top) */}
      <group position={[0.03, 0.082, top]}>
        <mesh position-z={0.002}>
          <boxGeometry args={[0.046, 0.046, 0.004]} />
          <meshStandardMaterial {...FINISH.alu} />
        </mesh>
        <mesh position-z={0.0043}>
          <boxGeometry args={[0.038, 0.038, 0.0008]} />
          <meshStandardMaterial color="#c8c3b4" roughness={0.3} metalness={0.9} />
        </mesh>
        <mesh position={[0.026, 0, 0.004]}>
          <cylinderGeometry args={[0.0012, 0.0012, 0.05, 8]} />
          <meshStandardMaterial {...FINISH.alu} />
        </mesh>
      </group>

      {/* VRM: chokes, then finned heatsinks over them (top and right of the socket) */}
      {chokes.map((p, i) => (
        <mesh key={i} position={[p[0], p[1], p[2] + 0.0035]} castShadow>
          <boxGeometry args={[0.0085, 0.0085, 0.007]} />
          <meshStandardMaterial color="#3a3c42" roughness={0.45} metalness={0.4} />
        </mesh>
      ))}
      <FinnedHeatsink position={[0.022, 0.135, top]} size={[0.085, 0.022, 0.017]} fins={7} />
      <FinnedHeatsink position={[0.083, 0.06, top]} size={[0.02, 0.085, 0.017]} fins={8} axis="y" />
      <mesh position={[0.023, 0.124, top + 0.017]}>
        <boxGeometry args={[0.08, 0.0012, 0.0006]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={1.8} toneMapped={false} />
      </mesh>

      {/* Rear I/O shroud (back edge, top) with the board name and an RGB light strip */}
      <group position={[0.108, 0.085, top]}>
        <RoundedBox args={[0.026, 0.12, 0.034]} radius={0.003} position-z={0.017} castShadow>
          <meshStandardMaterial color="#1a1b1f" roughness={0.35} metalness={0.7} />
        </RoundedBox>
        <mesh position={[0, 0.02, 0.0342]} rotation-z={Math.PI / 2}>
          <planeGeometry args={[0.05, 0.012]} />
          <meshBasicMaterial map={ioLabel} transparent toneMapped={false} />
        </mesh>
        <mesh position={[-0.0132, 0, 0.017]}>
          <boxGeometry args={[0.0008, 0.11, 0.03]} />
          <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={2} toneMapped={false} />
        </mesh>
      </group>

      {/* 8-pin CPU power (top-left) and 24-pin ATX power (left edge) */}
      <Connector position={[-0.096, 0.143, top]} size={[0.019, 0.009, 0.011]} rows={2} cols={4} />
      <Connector position={[-0.113, 0.06, top]} size={[0.009, 0.052, 0.012]} rows={12} cols={2} />

      {/* Memory slots A1 A2 B1 B2 (vertical, left of the socket) */}
      {[-0.067, -0.058, -0.047, -0.038].map((x) => (
        <Slot key={x} position={[x, 0.065, top]} length={0.133} vertical latch />
      ))}
      {memory &&
        [-0.058, -0.038].map((x, i) => (
          <group key={x} position={[x, 0.065, top + 0.009]}>
            <RoundedBox args={[0.0072, 0.133, 0.032]} radius={0.002} position-z={0.016} castShadow>
              <meshStandardMaterial color="#1c1d22" roughness={0.3} metalness={0.75} />
            </RoundedBox>
            {/* Brushed heat-spreader face and the RGB diffuser on top */}
            <mesh position={[0.0037, 0, 0.016]} rotation-y={Math.PI / 2}>
              <planeGeometry args={[0.03, 0.128]} />
              <meshStandardMaterial color="#30323a" roughness={0.25} metalness={0.9} />
            </mesh>
            <mesh position-z={0.034}>
              <boxGeometry args={[0.0068, 0.13, 0.004]} />
              <meshStandardMaterial color="#ffffff" emissive={i ? "#5ad1ff" : ACCENT} emissiveIntensity={2.2} toneMapped={false} />
            </mesh>
          </group>
        ))}

      {/* M.2 heatsink between the socket and the graphics slot */}
      <group position={[0.002, -0.023, top]}>
        <RoundedBox args={[0.12, 0.02, 0.006]} radius={0.0015} position-z={0.003} castShadow>
          <meshStandardMaterial {...FINISH.heatsink} />
        </RoundedBox>
        {ridges.map((x) => (
          <mesh key={x} position={[x, 0, 0.0068]}>
            <boxGeometry args={[0.0035, 0.018, 0.0016]} />
            <meshStandardMaterial {...FINISH.alu} />
          </mesh>
        ))}
      </group>

      {/* PCIe: steel-armoured x16 (the graphics card's), an x1 and an x4 below */}
      <Slot position={[0.015, -0.05, top]} length={0.2} armour latch />
      <Slot position={[0.037, -0.0865, top]} length={0.155} />
      <Slot position={[0.015, -0.124, top]} length={0.2} />

      {/* Chipset heatsink */}
      <group position={[-0.085, -0.098, top]}>
        <RoundedBox args={[0.05, 0.045, 0.01]} radius={0.003} position-z={0.005} castShadow>
          <meshStandardMaterial {...FINISH.heatsink} />
        </RoundedBox>
        <mesh position-z={0.0102} rotation-z={Math.PI / 4}>
          <ringGeometry args={[0.009, 0.0115, 4]} />
          <meshStandardMaterial {...FINISH.alu} />
        </mesh>
      </group>

      {/* SATA ports on the front edge */}
      {[-0.105, -0.115, -0.125, -0.135].map((y) => (
        <mesh key={y} position={[-0.116, y, top + 0.004]} castShadow>
          <boxGeometry args={[0.008, 0.0075, 0.008]} />
          <meshStandardMaterial color="#141518" roughness={0.6} />
        </mesh>
      ))}

      {/* Capacitors: by the VRM, and gold audio caps behind the isolation line */}
      {[[-0.02, 0.102], [-0.008, 0.102], [0.004, 0.102], [0.06, 0.105], [0.06, 0.02], [0.06, 0.008]].map(([x, y]) => (
        <Cap key={`${x}${y}`} position={[x, y, top]} />
      ))}
      {[[0.08, -0.105], [0.09, -0.112], [0.1, -0.105], [0.11, -0.115], [0.085, -0.13], [0.1, -0.135]].map(([x, y]) => (
        <Cap key={`a${x}${y}`} position={[x, y, top]} r={0.0034} h={0.009} gold />
      ))}

      {/* CMOS battery, fan headers, front-panel header */}
      <group position={[0.025, -0.105, top]}>
        <mesh position-z={0.0018} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.0101, 0.0101, 0.0034, 28]} />
          <meshStandardMaterial {...FINISH.alu} />
        </mesh>
      </group>
      <Connector position={[-0.02, 0.146, top]} size={[0.009, 0.004, 0.006]} rows={1} cols={4} color="#e8e8ea" />
      <Connector position={[-0.11, 0.105, top]} size={[0.009, 0.004, 0.006]} rows={1} cols={4} color="#e8e8ea" />
      <Connector position={[-0.02, -0.143, top]} size={[0.022, 0.006, 0.006]} rows={2} cols={5} />
      <Connector position={[-0.11, -0.072, top]} size={[0.006, 0.02, 0.008]} rows={10} cols={2} color="#1f3a8a" />

      {/* Standoff screws at the mounting holes */}
      {[[-0.112, 0.142], [0.04, 0.142], [0.112, 0.142], [-0.112, 0.0], [0.04, 0.0], [0.112, 0.0], [-0.112, -0.142], [0.04, -0.142], [0.112, -0.142]].map(([x, y]) => (
        <mesh key={`s${x}${y}`} position={[x, y, top + 0.0012]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.0028, 0.0028, 0.0024, 12]} />
          <meshStandardMaterial {...FINISH.alu} />
        </mesh>
      ))}
    </group>
  );
}

