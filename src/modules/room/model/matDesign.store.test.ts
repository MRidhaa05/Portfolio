import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { MAT_DESIGNS } from "@/modules/assets";
import { useMatDesignStore } from "./matDesign.store";

describe("prayer mat designs", () => {
  it("goes through every design and back to the first", () => {
    const seen = MAT_DESIGNS.map(() => {
      const { design, next } = useMatDesignStore.getState();
      next();
      return design;
    });
    expect(seen).toEqual(MAT_DESIGNS.map((d) => d.id));
    expect(useMatDesignStore.getState().design).toBe(MAT_DESIGNS[0].id);
  });

  it("has a picture for each", () => {
    for (const d of MAT_DESIGNS) expect(fs.existsSync(`public${d.texture}`), d.id).toBe(true);
  });
});
