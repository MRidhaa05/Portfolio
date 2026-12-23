import type { chess } from "@/modules/assets";

/** Flat pieces for the 2D board, drawn in a 45 × 45 box. */
const FOOT = "M11 39.5v-2.6c0-2 1.6-3.4 3.6-3.4h15.8c2 0 3.6 1.4 3.6 3.4v2.6z";
const SHAPES: Record<chess.Kind, string[]> = {
  p: ["M16.2 33.5c2.6-3.6 3.7-7.2 3.8-11.6h5c.1 4.4 1.2 8 3.8 11.6z", "M16.8 22.4c0-1.5 1.1-2.4 2.6-2.4h6.2c1.5 0 2.6.9 2.6 2.4z", "M22.5 8.2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z", FOOT],
  r: ["M15.6 33.5l1-14.5h11.8l1 14.5z", "M12.5 8.5h4.6v3.2h3.3V8.5h4.2v3.2h3.3V8.5h4.6v7.4l-3.4 3.6H15.9l-3.4-3.6z", FOOT],
  n: ["M15 33.5c.2-6.4 6.6-7.6 6-13.2-1.4 1.5-3 2-4.8 2.4l-3.4 2.9c-1.6 1.2-4.4-.6-4-2.9 1.2-4.6 3.6-8.6 6.5-12l.6-4.4 3.6 3.1C28.4 10 32 17 31 33.5z", FOOT],
  b: ["M17 33.5c1.6-1.8 2.4-3.6 2.7-5.8h5.6c.3 2.2 1.1 4 2.7 5.8z", "M22.5 10c5.4 4.2 8 8.6 5.4 15.2H17.1C14.5 18.6 17.1 14.2 22.5 10z", "M15.8 28c0-1.6 1-2.8 2.6-2.8h8.2c1.6 0 2.6 1.2 2.6 2.8z", "M22.5 5.4a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z", FOOT],
  q: ["M15.4 33.5l-1.2-6.4h16.6l-1.2 6.4z", "M14 27.8L8.6 13.4l6.9 6.2 1.6-9.6 5.4 8.6 5.4-8.6 1.6 9.6 6.9-6.2L31 27.8z", "M8.2 10.4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM17 6.8a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM28 6.8a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM36.8 10.4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z", FOOT],
  k: ["M21.1 4.5h2.8v2.8h2.9v2.7h-2.9v4h-2.8v-4h-2.9V7.300h2.900z", "M22.5 15.500c4-5.200 13.200-3.600 12.700 3.800-.3 4-3.600 6.500-4.800 9.700H14.600c-1.200-3.200-4.500-5.700-4.800-9.700-.5-7.400 8.700-9 12.700-3.800z", "M15.200 33.500l-.8-4.900h16.200l-.8 4.900z", FOOT],
};
const DETAILS: Partial<Record<chess.Kind, string>> = { b: "M22.5 14.500v6.500M19.400 17.700h6.200", n: "M17.400 14.300h.1", k: "M22.500 17v9.500" };

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 > 110;
};

export function PieceIcon({ kind, color }: { kind: chess.Kind; color: string }) {
  const line = light(color) ? "#2b1f18" : "#f6ecd9";
  return (
    <g fill={color} stroke={line} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round">
      {SHAPES[kind].map((d) => (
        <path key={d} d={d} />
      ))}
      {DETAILS[kind] && <path d={DETAILS[kind]} fill="none" strokeWidth={kind === "n" ? 2.6 : 1.5} />}
    </g>
  );
}
