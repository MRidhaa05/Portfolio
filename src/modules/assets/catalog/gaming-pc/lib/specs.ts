/** Your PC's parts — shown on hover and in the close-up. Edit to match your build. */
export const PC_SPECS = {
  cpu: "AMD Ryzen 5 7500X3D",
  gpu: "AMD Radeon RX 9060 XT",
  motherboard: "AMD B650 motherboard",
  storage: "External hard drive (on top)",
} as const;

/** The case, metres (measured from the model). Origin = floor under its centre; glass side +X, front -Z. */
export const CASE = { width: 0.225, height: 0.49, depth: 0.488 } as const;

/**
 * The whole tower: "Custom Gaming PC" from Sketchfab (see CREDITS.md), made light enough for
 * the room, with the case in black, the power supply relabelled "750W TUF GAMING" and a black
 * Radeon RX 9060 XT (a model of its own) in place of its graphics card.
 */
export const PC_MODEL = "custom-pc.glb";

/** The same model's motherboard, with its liquid cooler and memory rebuilt (drawn by ui/Board.tsx). */
export const BOARD_MODEL = "custom-pc-board.glb";
