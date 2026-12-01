import * as THREE from "three";
import { createCanvasTexture, drawWoodGrain, palette } from "@/shared/three";
import { createRandom } from "@/shared/lib";

/** Oak plank flooring: 8 rows per tile, staggered joints, subtle seams. */
export function createPlankTexture(repeat: number): THREE.CanvasTexture {
  const size = 1024;
  const rows = 8;
  const rowHeight = size / rows;
  const random = createRandom(42);

  const texture = createCanvasTexture(size, size, (ctx) => {
    for (let row = 0; row < rows; row++) {
      const y = row * rowHeight;
      let x = -random() * size * 0.5;
      let plank = 0;
      while (x < size) {
        const length = size * (0.45 + random() * 0.5);
        const shade = random() * 0.06 - 0.03;
        drawWoodGrain(ctx, Math.max(0, x), y, Math.min(length, size - Math.max(0, x)), rowHeight, {
          base: new THREE.Color(palette.floorOak).offsetHSL(0, 0, shade).getStyle(),
          grain: palette.floorOakGrain,
          seed: row * 31 + plank * 7 + 1,
          density: 40,
        });
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "#5c432c";
        ctx.fillRect(Math.max(0, x), y, 2, rowHeight); // end joint
        x += length;
        plank++;
      }
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = "#5c432c";
      ctx.fillRect(0, y, size, 2); // long seam
      ctx.globalAlpha = 1;
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  return texture;
}
