import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { creditLine, LICENSES, MODEL_CREDITS } from "./credits";

describe("credits", () => {
  it("names the author and links to the work wherever the licence asks for it", () => {
    for (const c of MODEL_CREDITS.filter((m) => m.license !== "CC0")) {
      expect(c.author, c.id).toBeTruthy();
      expect(c.url, c.id).toMatch(/^https:/);
      expect(LICENSES[c.license].url).toMatch(/^https:/);
    }
  });

  it("knows every credit the assets ask for", () => {
    const dir = "src/modules/assets/catalog";
    const ids = fs
      .readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f))
      .flatMap((f) => [...fs.readFileSync(`${dir}/${f}`, "utf8").matchAll(/credit: (?:def\.credit \?\? )?"(\w+)"/g)].map((m) => m[1]));
    expect(ids.length).toBeGreaterThan(5);
    for (const id of ids) expect(creditLine(id), id).toBeTruthy();
  });
});
