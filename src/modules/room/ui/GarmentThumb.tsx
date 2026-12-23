"use client";

import { useLayoutEffect, useRef } from "react";
import { drawThumbnail, type Piece, type PieceStyle } from "@/modules/avatar";

/** A small picture of a piece of clothing in its design and colours. */
export function GarmentThumb({ piece, style, size }: { piece: Piece; style: PieceStyle; size: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { design, color, accent } = style;
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawThumbnail(ctx, piece, { design, color, accent }, size * 2);
  }, [piece, design, color, accent, size]);
  return <canvas ref={canvas} aria-hidden width={size * 2} height={size * 2} className="pointer-events-none shrink-0" style={{ width: size, height: size }} />;
}
