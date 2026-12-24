import { describe, expect, it } from "vitest";
import { hslToHex, menuColours, rgbToHsl, themeFromPixels } from "./theme";

const pixels = (...colours: [number, number, number][]) => colours.flatMap((c) => [...c, 255]);
const hueOf = (hex: string) => {
  const v = parseInt(hex.slice(1), 16);
  return rgbToHsl(v >> 16, (v >> 8) & 255, v & 255);
};

describe("music theme", () => {
  it("converts colours both ways", () => {
    expect(hslToHex(0, 1, 0.5)).toBe("#ff0000");
    expect(rgbToHsl(0, 0, 255)).toEqual([240, 1, 0.5]);
  });

  it("takes the cover's vivid colour, not its black and white", () => {
    const theme = themeFromPixels(pixels([0, 0, 0], [255, 255, 255], [10, 10, 10], [220, 30, 40]));
    const [h] = hueOf(theme.accent);
    expect(Math.min(h, 360 - h)).toBeLessThan(12);
  });

  it("stays neutral for a greyscale cover", () => {
    const [, s] = hueOf(themeFromPixels(pixels([20, 20, 20], [200, 200, 200])).accent);
    expect(s).toBeLessThan(0.1);
  });

  it("gives the menu valid colours", () => {
    for (const colour of Object.values(menuColours("#5ef08a"))) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
  });
});
