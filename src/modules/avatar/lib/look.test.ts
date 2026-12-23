import { describe, expect, it } from "vitest";
import { PIECES } from "../config/clothes";
import { CUSTOM_OUTFIT, OUTFITS } from "../config/outfits";
import { outfitById, outfitIdOf, readLook, sameLook, shuffleLook } from "./look";

const [usual, wave] = OUTFITS;

describe("looks", () => {
  it("recognises every ready-made outfit, and anything else as your own mix", () => {
    for (const o of OUTFITS) expect(outfitIdOf(o.look)).toBe(o.id);
    expect(outfitIdOf({ ...usual.look, shoes: { design: "plain", color: "#b5303c", accent: "#f2f0ec" } })).toBe(CUSTOM_OUTFIT);
  });

  it("ignores a second colour that can't be seen, but not one that can", () => {
    const top = { ...usual.look.top, accent: "#123456" };
    expect(sameLook({ ...usual.look, top }, usual.look)).toBe(true);
    expect(sameLook({ ...wave.look, top: { ...wave.look.top, accent: "#123456" } }, wave.look)).toBe(false);
  });

  it("only reads back saves that are complete and valid", () => {
    for (const o of OUTFITS) expect(readLook(JSON.parse(JSON.stringify(o.look)))).toEqual(o.look);
    expect(readLook(undefined)).toBeNull();
    expect(readLook({ top: usual.look.top })).toBeNull();
    expect(readLook({ ...usual.look, top: { ...usual.look.top, design: "gone" } })).toBeNull();
    expect(readLook({ ...usual.look, top: { ...usual.look.top, color: "url(x)" } })).toBeNull();
  });

  it("falls back to your usual without a mix", () => {
    expect(outfitById(CUSTOM_OUTFIT, null)).toBe(usual);
    expect(outfitById(CUSTOM_OUTFIT, wave.look).look).toBe(wave.look);
  });

  it("shuffles to a valid look, with a second colour that shows", () => {
    for (const r of [0, 0.3, 0.77, 0.9999]) {
      const look = shuffleLook(() => r);
      expect(readLook(look)).toEqual(look);
      for (const p of PIECES) expect(look[p].accent).not.toBe(look[p].color);
    }
  });
});
