/** Your PC's parts — shown on hover and in the close-up. Edit to match your build. */
export const PC_SPECS = {
  cpu: "AMD Ryzen 5 7500X3D",
  gpu: "AMD Radeon RX 9060 XT",
  motherboard: "AMD B650 motherboard",
  storage: "External hard drive (on top)",
} as const;

/**
 * Case, metres, sized around the downloaded build. Origin = floor under the case
 * centre; glass side +X.
 */
export const CASE = { width: 0.27, height: 0.485, depth: 0.57, panel: 0.006, feet: 0.008 } as const;

/**
 * The downloaded build (public/models/room/gaming-pc.glb, the tower from
 * "gaming_desktop_pc.glb", scaled to 0.47 m tall). In the file its glass side faces
 * +Z and its front +X; a quarter turn puts the glass on +X.
 */
export const PC_MODEL = { file: "gaming-pc.glb", rotationY: Math.PI / 2 } as const;
