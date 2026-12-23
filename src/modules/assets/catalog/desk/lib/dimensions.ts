/**
 * Desk measurements (metres). Origin = floor, centre of the desk's main top; the
 * front edge faces +Z, the wall is at -Z. (The return on the right reaches further forward.)
 */
export const DESK = {
  width: 2.0,
  depth: 0.92,
  height: 0.74,
  top: 0.03,
} as const;

/**
 * The ultrawide monitor (desk space): picture centre and size. It stands centred in
 * front of the chair, facing it, and shows the portfolio. Its picture sits 0.246 m
 * above the desk top on the downloaded model (monitor-wide.glb).
 */
export const SCREEN = {
  center: [-0.06, DESK.height + 0.2456, -0.19] as const,
  width: 0.6105,
  height: 0.2685,
  yaw: 0,
  /** The glass curves towards you at the sides: [distance from the middle, depth], measured on the model. */
  curve: [[0, -0.014], [0.0842, -0.0124], [0.1523, -0.0092], [0.2017, -0.0033], [0.2572, 0.0073], [0.3053, 0.0207]] as const,
} as const;

/** The monitor's stand: a flat foot on the desk and a neck up to the back of the screen. */
export const MONITOR_STAND = {
  foot: { width: 0.25, depth: 0.19, thickness: 0.012 },
  neck: { width: 0.06, depth: 0.025 },
} as const;

/** 55″ TV mounted on the wall above the monitors. */
export const WALL_TV = {
  center: [-0.17, 1.95, -DESK.depth / 2 + 0.005] as const,
  width: 1.21,
  height: 0.68,
} as const;

/** Gaming mouse and its pad (desk space), just right of the keyboard so the arm reaches naturally. */
export const MOUSE = { x: 0.31, z: 0.15 } as const;
