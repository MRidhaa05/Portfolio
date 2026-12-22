"use client";

/** Open walnut bookshelf (metres). Origin = floor under the middle of its back; shelves face +Z. */
export const SHELF = {
  width: 0.9,
  height: 1.8,
  depth: 0.32,
  board: 0.022,
  /** Height of the top face of each shelf board, bottom to top. */
  levels: [0.06, 0.46, 0.86, 1.26],
} as const;

const WALNUT = { color: "#5a3b26", roughness: 0.55, metalness: 0.05 } as const;

/** Open bookshelf in walnut to match the wardrobe: two sides, a back, four shelves and a top. */
export function Bookshelf() {
  const { width: W, height: H, depth: D, board: B, levels } = SHELF;
  const box = (key: string, size: [number, number, number], position: [number, number, number]) => (
    <mesh key={key} position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial {...WALNUT} />
    </mesh>
  );
  return (
    <group>
      {box("left", [B, H, D], [-W / 2 + B / 2, H / 2, D / 2])}
      {box("right", [B, H, D], [W / 2 - B / 2, H / 2, D / 2])}
      {box("back", [W, H, 0.01], [0, H / 2, 0.005])}
      {box("top", [W, B, D], [0, H - B / 2, D / 2])}
      {levels.map((y, i) => box(`shelf${i}`, [W - B * 2, B, D - 0.01], [0, y - B / 2, D / 2 + 0.005]))}
    </group>
  );
}
