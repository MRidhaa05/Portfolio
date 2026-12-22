"use client";

import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { createCanvasTexture, useDisposable } from "@/shared/three";
import { ACCENT, Fan, FINISH } from "./parts";

/** Card size (metres): length along the case, how far it sticks out from the board, thickness. */
export const GPU = { length: 0.29, depth: 0.125, thickness: 0.05 } as const;
/**
 * 8-pin power: where along the card the socket is (card space, +z = front), how far
 * the plug stands out of the edge, and the top of the PSU shroud below the card
 * (card space; the card sits 0.249 m up, the shroud top at 0.14 m).
 */
const POWER = { z: 0.06, plugDepth: 0.012, shroudTop: 0.14 - 0.249 } as const;

/** Backplate: brushed metal with a pattern of vent slots and the model name. */
function createBackplateTexture() {
  return createCanvasTexture(1024, 440, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, "#2a2c33");
    grad.addColorStop(0.5, "#3a3d46");
    grad.addColorStop(1, "#2a2c33");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 440);
    // Brushed streaks
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.012 + (i % 7) * 0.003})`;
      ctx.fillRect(0, (i * 37) % 440, 1024, 1);
    }
    // Angled vent slots at the far end (where air flows through the fins)
    ctx.fillStyle = "#0b0c0e";
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.translate(700 + i * 18, 70);
      ctx.rotate(-0.35);
      ctx.fillRect(0, 0, 8, 300);
      ctx.restore();
    }
    // Screw points and the name
    ctx.fillStyle = "#11121a";
    for (const [x, y] of [[40, 40], [40, 400], [980, 40], [980, 400], [420, 220]]) {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#cfd2d8";
    ctx.font = "700 54px system-ui, sans-serif";
    ctx.fillText("RADEON RX 9060 XT", 70, 250);
  });
}

/** Model name for the side that faces the glass. */
function createSideLabel() {
  return createCanvasTexture(512, 80, (ctx) => {
    ctx.fillStyle = "#e6e8ec";
    ctx.font = "800 50px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText("RX 9060 XT", 12, 42);
  });
}

/**
 * The graphics card in detail, as it hangs in the case: origin = middle of the card,
 * x = out from the motherboard (towards the glass), y = up, z = along the case
 * (+z = front). Triple-fan faceted shroud underneath, aluminium fin stack and copper
 * heat pipes visible at the edges, brushed backplate on top, an RGB light bar and the
 * model name on the edge facing the glass, an 8-pin power socket with its cable, PCIe
 * gold fingers and the I/O bracket with display ports.
 */
export function Gpu() {
  const backplate = useDisposable(createBackplateTexture);
  const label = useDisposable(createSideLabel);
  const { length: L, depth: Dp, thickness: T } = GPU;
  const fins = useMemo(() => Array.from({ length: 52 }, (_, i) => -L / 2 + 0.012 + i * ((L - 0.03) / 51)), [L]);
  // 8-pin power: the plug sits in the socket on the edge facing the glass; its sleeved
  // wires (two rows of four, combed together) bend down into the PSU shroud below.
  const powerWires = useMemo(
    () =>
      [-0.0075, -0.0025, 0.0025, 0.0075].flatMap((dz) =>
        [-0.0022, 0.0022].map((dy) => {
          const x = Dp / 2 + POWER.plugDepth;
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(x - 0.002, dy, POWER.z + dz),
            new THREE.Vector3(x + 0.012, dy, POWER.z + dz),
            new THREE.Vector3(x + 0.024, dy - 0.02, POWER.z + dz * 1.1),
            new THREE.Vector3(x + 0.026, -0.06, POWER.z + dz * 1.25),
            new THREE.Vector3(x + 0.022, POWER.shroudTop + 0.002, POWER.z + dz * 1.25),
          ]);
          return new THREE.TubeGeometry(curve, 24, 0.0019, 6, false);
        }),
      ),
    [Dp],
  );

  const shroudY = -T / 2 + 0.009; // lower shroud (fans)
  return (
    <group>
      {/* Lower shroud: dark body with faceted gunmetal plates */}
      <RoundedBox args={[Dp, 0.018, L]} radius={0.004} position-y={shroudY} castShadow>
        <meshStandardMaterial color="#17181d" roughness={0.4} metalness={0.5} />
      </RoundedBox>
      {[-0.1, 0, 0.1].map((z, i) => (
        <mesh key={z} position={[Dp / 2 - 0.006, shroudY + 0.002, z]} rotation-z={0.5} castShadow>
          <boxGeometry args={[0.02, 0.004, 0.07]} />
          <meshStandardMaterial color={i === 1 ? "#5c606b" : "#3a3d46"} roughness={0.3} metalness={0.85} />
        </mesh>
      ))}
      {/* Fins between the shroud and the backplate, seen along the edges */}
      {fins.map((z, i) => (
        <mesh key={z} position={[0, 0.0005, z]} castShadow={i % 6 === 0}>
          <boxGeometry args={[Dp - 0.01, T - 0.026, 0.0011]} />
          <meshStandardMaterial {...FINISH.alu} />
        </mesh>
      ))}
      {/* Copper heat pipes curling out of the fin stack at the front end */}
      {[-0.03, -0.01, 0.01, 0.03].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.0, L / 2 - 0.004]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.008, 0.0028, 8, 16, Math.PI]} />
            <meshStandardMaterial {...FINISH.copper} />
          </mesh>
        </group>
      ))}
      {/* Edge facing the glass: shroud strip with the light bar and the name */}
      <mesh position={[Dp / 2 - 0.002, 0.004, 0]}>
        <boxGeometry args={[0.004, T - 0.02, L - 0.004]} />
        <meshStandardMaterial color="#1b1c22" roughness={0.35} metalness={0.55} transparent opacity={0.85} />
      </mesh>
      <mesh position={[Dp / 2 + 0.0003, T / 2 - 0.012, 0]}>
        <boxGeometry args={[0.001, 0.0035, L - 0.03]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={2.6} toneMapped={false} />
      </mesh>
      <mesh position={[Dp / 2 + 0.0006, 0.0, -0.04]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[0.13, 0.02]} />
        <meshBasicMaterial map={label} transparent toneMapped={false} />
      </mesh>
      {/* Backplate on top */}
      <mesh position-y={T / 2 - 0.002} castShadow>
        <boxGeometry args={[Dp, 0.003, L]} />
        <meshStandardMaterial color="#2a2c33" roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh position-y={T / 2 - 0.0004} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[L - 0.004, Dp - 0.004]} />
        <meshStandardMaterial map={backplate} roughness={0.3} metalness={0.8} />
      </mesh>
      {/* 8-pin power: socket in the edge, the plug pushed into it, wires down into the shroud */}
      <mesh position={[Dp / 2 - 0.003, 0, POWER.z]}>
        <boxGeometry args={[0.008, 0.012, 0.022]} />
        <meshStandardMaterial {...FINISH.plastic} />
      </mesh>
      <RoundedBox args={[POWER.plugDepth, 0.0105, 0.021]} radius={0.0012} position={[Dp / 2 + POWER.plugDepth / 2, 0, POWER.z]} castShadow>
        <meshStandardMaterial color="#1b1c20" roughness={0.6} />
      </RoundedBox>
      <mesh position={[Dp / 2 + POWER.plugDepth / 2, 0.0058, POWER.z - 0.008]}>
        <boxGeometry args={[0.006, 0.0016, 0.004]} />
        <meshStandardMaterial color="#26272c" roughness={0.6} />
      </mesh>
      {powerWires.map((wire, i) => (
        <mesh key={i} geometry={wire} castShadow={i === 0}>
          <meshStandardMaterial color="#141417" roughness={0.8} />
        </mesh>
      ))}
      {/* Rubber grommet in the shroud where the wires go through */}
      <RoundedBox args={[0.022, 0.003, 0.032]} radius={0.0012} position={[Dp / 2 + POWER.plugDepth + 0.022, POWER.shroudTop + 0.0012, POWER.z]}>
        <meshStandardMaterial color="#070708" roughness={0.9} />
      </RoundedBox>
      {/* PCIe gold fingers into the motherboard slot */}
      <mesh position={[-Dp / 2 - 0.004, 0.006, -0.03]}>
        <boxGeometry args={[0.008, 0.0016, 0.09]} />
        <meshStandardMaterial {...FINISH.gold} />
      </mesh>
      {/* I/O bracket at the back with the display ports */}
      <group position={[-0.005, 0.0, -L / 2 - 0.002]}>
        <mesh>
          <boxGeometry args={[0.012, T + 0.01, 0.0015]} />
          <meshStandardMaterial {...FINISH.alu} />
        </mesh>
        {[-0.016, -0.004, 0.008, 0.02].map((y, i) => (
          <mesh key={y} position={[0, y, -0.001]}>
            <boxGeometry args={[0.007, i === 3 ? 0.0045 : 0.0035, 0.002]} />
            <meshStandardMaterial color="#050506" />
          </mesh>
        ))}
      </group>
      {/* Three fans underneath, blowing up into the fins */}
      {[-0.095, 0, 0.095].map((z) => (
        <Fan key={z} position={[0, -T / 2 + 0.008, z]} rotation={[Math.PI / 2, 0, 0]} size={0.088} speed={0.8} thickness={0.012} frame={false} />
      ))}
    </group>
  );
}
