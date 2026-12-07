"use client";

import { useEffect, useState } from "react";
import * as THREE from "three";
import { createCanvasTexture } from "@/shared/three";
import type { AssetProps } from "../../../model/types";

/** Placeholder shown until you add the image file (no artwork of our own). */
function placeholder(label: string, src: string, aspect: number) {
  const w = 512;
  const h = Math.round(512 / aspect);
  return createCanvasTexture(w, h, (ctx) => {
    ctx.fillStyle = "#ece6dc";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#b9ae9d";
    ctx.lineWidth = 6;
    ctx.setLineDash([18, 12]);
    ctx.strokeRect(28, 28, w - 56, h - 56);
    ctx.setLineDash([]);
    ctx.fillStyle = "#6f6a62";
    ctx.textAlign = "center";
    ctx.font = "600 40px system-ui, sans-serif";
    ctx.fillText(label, w / 2, h / 2 - 30);
    ctx.font = "400 22px system-ui, sans-serif";
    ctx.fillText("Add your image:", w / 2, h / 2 + 24);
    ctx.font = "500 20px ui-monospace, monospace";
    ctx.fillText(`public${src}`, w / 2, h / 2 + 56);
  });
}

/**
 * A framed picture for a wall: posters, album covers, prints. Shows the image at
 * `options.src` (a file you put in /public); until it exists, a labelled placeholder.
 * Options: `src`, `width`, `height` (metres), `label`, `frame` (colour).
 * Origin = centre of the picture; it faces +Z (hang it with the back to a wall).
 */
export function PictureFrame({ options = {} }: AssetProps) {
  const src = String(options.src ?? "");
  const width = Number(options.width ?? 0.6);
  const height = Number(options.height ?? 0.9);
  const label = String(options.label ?? "Your picture");
  const frameColor = String(options.frame ?? "#1d1d1f");
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let disposed = false;
    let loaded: THREE.Texture | null = null;
    const fallback = () => {
      if (disposed) return;
      loaded = placeholder(label, src, width / height);
      setTexture(loaded);
    };
    if (!src) fallback();
    else
      new THREE.TextureLoader().load(
        src,
        (t) => {
          if (disposed) return t.dispose();
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 8;
          loaded = t;
          setTexture(t);
        },
        undefined,
        fallback,
      );
    return () => {
      disposed = true;
      loaded?.dispose();
    };
  }, [src, label, width, height]);

  const border = 0.03;
  const mat = Math.min(width, height) * 0.06;
  return (
    <group>
      <mesh position-z={0.015} castShadow>
        <boxGeometry args={[width + border * 2 + mat * 2, height + border * 2 + mat * 2, 0.03]} />
        <meshStandardMaterial color={frameColor} roughness={0.5} />
      </mesh>
      <mesh position-z={0.034}>
        <planeGeometry args={[width + mat * 2, height + mat * 2]} />
        <meshStandardMaterial color="#f6f3ee" roughness={0.9} />
      </mesh>
      <mesh position-z={0.04}>
        <planeGeometry args={[width, height]} />
        {texture ? <meshStandardMaterial key={texture.uuid} map={texture} roughness={0.6} /> : <meshStandardMaterial key="empty" color="#e4ded6" />}
      </mesh>
    </group>
  );
}
