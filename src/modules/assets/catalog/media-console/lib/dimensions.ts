/** The console (metres). Origin = floor, centre; back against the wall (-Z). */
export const CONSOLE = { width: 1.8, height: 0.58, depth: 0.42, legs: 0.14, board: 0.022 } as const;

/** The open bay in the middle, for records. */
export const BAY = { width: 0.56, back: -0.17 } as const;

/** Turntable: origin on the console's top, middle of its plinth. */
export const TURNTABLE = {
  position: [-0.5, CONSOLE.height, 0.022] as [number, number, number],
  width: 0.45,
  depth: 0.345,
  /** Underside and top of the plinth (it stands on feet). */
  bottom: 0.018,
  top: 0.072,
  /** Where the record spins, and how high its face is. */
  record: { x: -0.045, z: 0.008, y: 0.0965, radius: 0.15 },
} as const;

/** Amplifier: origin on the console's top. */
export const AMP = { position: [0.52, CONSOLE.height, 0] as [number, number, number], width: 0.4, height: 0.125, depth: 0.31, feet: 0.014 } as const;
