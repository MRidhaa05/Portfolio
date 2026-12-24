/** Colours for the TV (`from` → `to` background, `accent`), the glow on the wall and the menu. */
export interface MusicTheme {
  from: string;
  to: string;
  accent: string;
}

/** h 0–360, s and l 0–1 → "#rrggbb". */
export function hslToHex(h: number, s: number, l: number): string {
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/** "#rrggbb" or 0–255 channels → h 0–360, s and l 0–1. */
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const [x, y, z] = [r / 255, g / 255, b / 255];
  const max = Math.max(x, y, z);
  const min = Math.min(x, y, z);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
  return [h * 60, s, l];
}

const HUES = 24;

/**
 * Picks a cover's main colour: the hue with the most vivid pixels. The theme is built from
 * that hue at fixed lightness, so white text is readable on it. Greyscale covers give greys.
 */
export function themeFromPixels(rgba: ArrayLike<number>): MusicTheme {
  const buckets = Array.from({ length: HUES }, () => ({ weight: 0, x: 0, y: 0, s: 0 }));
  let total = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const [h, s, l] = rgbToHsl(rgba[i], rgba[i + 1], rgba[i + 2]);
    const weight = s * (1 - Math.abs(2 * l - 1)); // black, white and grey hardly count
    const bucket = buckets[Math.floor((h / 360) * HUES) % HUES];
    const angle = (h * Math.PI) / 180;
    bucket.weight += weight;
    bucket.x += Math.cos(angle) * weight;
    bucket.y += Math.sin(angle) * weight;
    bucket.s += s * weight;
    total++;
  }
  const best = buckets.reduce((a, b) => (b.weight > a.weight ? b : a));
  const grey = best.weight / total < 0.01;
  const hue = grey ? 220 : ((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360;
  const saturation = grey ? 0.06 : Math.min(0.85, Math.max(0.35, best.s / best.weight));
  return {
    from: hslToHex(hue, saturation * 0.8, 0.09),
    to: hslToHex(hue, saturation * 0.8, 0.24),
    accent: hslToHex(hue, saturation, 0.66),
  };
}

/** The menu's highlight in the same hue: a light-to-strong gradient and its text colours. */
export function menuColours(accent: string) {
  const value = parseInt(accent.slice(1), 16);
  const [h, s] = rgbToHsl(value >> 16, (value >> 8) & 255, value & 255);
  const strength = Math.min(s, 0.8);
  return {
    "--menu-light": hslToHex(h, strength, 0.52),
    "--menu-strong": hslToHex(h, strength, 0.36),
    "--menu-soft": hslToHex(h, strength, 0.86),
    "--menu-soft-end": hslToHex(h, strength, 0.74),
    "--menu-ink": hslToHex(h, strength, 0.15),
  };
}
