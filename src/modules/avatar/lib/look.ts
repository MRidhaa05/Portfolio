import { ACCENTS, BASE_COLOURS, DESIGNS, PIECES, SWATCHES, type Look, type Piece, type PieceStyle } from "../config/clothes";
import { CUSTOM_OUTFIT, OUTFITS, type Outfit } from "../config/outfits";

/** The colour a piece really has, also when it keeps your model's own. */
export const mainColour = (piece: Piece, style: PieceStyle) => style.color ?? BASE_COLOURS[piece];

/** Main colours of a look, for swatches: top, bottom, shoes. */
export const lookColours = (look: Look) => PIECES.map((piece) => mainColour(piece, look[piece]));

function sameStyle(piece: Piece, a: PieceStyle, b: PieceStyle) {
  // (The second colour doesn't show on a plain piece.)
  return a.design === b.design && mainColour(piece, a) === mainColour(piece, b) && (a.design === "plain" || a.accent === b.accent);
}

export const sameLook = (a: Look, b: Look) => PIECES.every((piece) => sameStyle(piece, a[piece], b[piece]));

/** Which ready-made outfit this is, or `custom`. */
export const outfitIdOf = (look: Look) => OUTFITS.find((o) => sameLook(o.look, look))?.id ?? CUSTOM_OUTFIT;

/** An outfit by id; `custom` is your own mix. Unknown ids give your usual. */
export function outfitById(id: string, mix: Look | null): Outfit {
  if (id === CUSTOM_OUTFIT && mix) return { id, name: "My mix · Custom", description: "Put together at the wardrobe.", look: mix };
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}

const HEX = /^#[0-9a-f]{6}$/i;

/** A saved look, or null if it isn't one (an old save, a design that no longer exists). */
export function readLook(saved: unknown): Look | null {
  const look = saved as Partial<Record<Piece, Partial<PieceStyle>>> | null | undefined;
  const good = PIECES.every((piece) => {
    const style = look?.[piece];
    return !!style && DESIGNS[piece].some((d) => d.id === style.design) && (style.color === null || HEX.test(style.color ?? "")) && HEX.test(style.accent ?? "");
  });
  return good ? (look as Look) : null;
}

/** A random look. `random` returns 0–1, like Math.random. */
export function shuffleLook(random: () => number = Math.random): Look {
  const pick = <T>(from: readonly T[]) => from[Math.min(from.length - 1, Math.floor(random() * from.length))];
  const style = (piece: Piece) => {
    const color = pick(SWATCHES[piece]);
    return { design: pick<{ id: string }>(DESIGNS[piece]).id, color, accent: pick(ACCENTS.filter((c) => c !== color)) };
  };
  return Object.fromEntries(PIECES.map((piece) => [piece, style(piece)])) as unknown as Look;
}
