"use client";

import { RepeatWrapping } from "three";
import { createCanvasTexture, useDisposable } from "@/shared/three";

/** Size of the rubber gym flooring (metres). Origin = centre, on the floor. */
export const GYM_FLOOR = { width: 4.6, depth: 4.2 } as const;

function createRubberTexture() {
  return createCanvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = "#26272b";
    ctx.fillRect(0, 0, 512, 512);
    // Fleck pattern of recycled-rubber tiles
    for (let i = 0; i < 2600; i++) {
      const x = (i * 97) % 512;
      const y = (i * 61 + ((i * 13) % 7) * 17) % 512;
      ctx.fillStyle = i % 9 === 0 ? "#4a4c53" : "#303136";
      ctx.fillRect(x, y, 2, 2);
    }
    // Tile seams every 1 m (tile texture is 2 × 2 m)
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 255, 512, 2);
    ctx.fillRect(255, 0, 2, 512);
  });
}

/** Black recycled-rubber tiles marking out the gym corner. */
export function GymFloor() {
  const map = useDisposable(() => {
    const t = createRubberTexture();
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(GYM_FLOOR.width / 2, GYM_FLOOR.depth / 2);
    return t;
  });
  return (
    <mesh position-y={0.006} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[GYM_FLOOR.width, GYM_FLOOR.depth]} />
      <meshStandardMaterial map={map} roughness={0.95} />
    </mesh>
  );
}
