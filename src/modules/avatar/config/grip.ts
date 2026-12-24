/**
 * How the right hand holds something small between the pads of the thumb, index and middle
 * finger, for things of different thickness. Solved against this character's own hand mesh:
 * at each `half` (half the thickness, metres) the three fingertips just touch the surface
 * and the fingers arch clear of whatever sticks up above it. In between, blend.
 *
 *  - `thumb`: base joint x, y, z, then how far the middle and end joints bend (radians)
 *  - `index`, `middle`: bend of the three joints, then sideways spread
 *  - `centre`: where the thing sits, from the wrist, in the hand's own space (model metres)
 *  - `up`: the direction that points up while holding, in the hand's own space
 *  - `across`: from the thumb to the fingers, in the hand's own space
 */
export interface PinchPose {
  half: number;
  thumb: number[];
  index: number[];
  middle: number[];
  centre: number[];
  up: number[];
  across: number[];
}

export const PINCH: PinchPose[] = [
  { half: 0.003, thumb: [0.4, -0.525, 0.56, -0.132, 0.824], index: [0.659, 0.817, 0.199, -0.133], middle: [0.617, 0.957, 0.626, 0.135], centre: [-0.0798, -0.0496, 0.0109], up: [0.54, 0.79, -0.29], across: [-0.787, 0.352, -0.507] },
  { half: 0.004, thumb: [0.41, -0.507, 0.562, -0.148, 0.817], index: [0.634, 0.808, 0.248, -0.126], middle: [0.581, 0.962, 0.612, 0.12], centre: [-0.0803, -0.0496, 0.011], up: [0.528, 0.808, -0.263], across: [-0.825, 0.415, -0.383] },
  { half: 0.0055, thumb: [0.411, -0.498, 0.561, -0.095, 0.807], index: [0.603, 0.783, 0.215, -0.124], middle: [0.572, 0.902, 0.659, 0.117], centre: [-0.0816, -0.0497, 0.0122], up: [0.527, 0.795, -0.302], across: [-0.795, 0.335, -0.505] },
  { half: 0.007, thumb: [0.4, -0.46, 0.561, -0.134, 0.811], index: [0.603, 0.783, 0.123, -0.123], middle: [0.562, 0.865, 0.703, 0.103], centre: [-0.082, -0.0503, 0.013], up: [0.526, 0.794, -0.304], across: [-0.787, 0.318, -0.529] },
  { half: 0.009, thumb: [0.37, -0.461, 0.559, -0.12, 0.802], index: [0.55, 0.762, 0.142, -0.119], middle: [0.508, 0.878, 0.681, 0.055], centre: [-0.0836, -0.0496, 0.0135], up: [0.522, 0.797, -0.303], across: [-0.785, 0.31, -0.537] },
  { half: 0.011, thumb: [0.321, -0.411, 0.546, -0.207, 0.798], index: [0.503, 0.736, 0.206, -0.12], middle: [0.461, 0.907, 0.636, 0.035], centre: [-0.0844, -0.0489, 0.0145], up: [0.527, 0.794, -0.302], across: [-0.773, 0.301, -0.558] },
  { half: 0.013, thumb: [0.311, -0.347, 0.533, -0.284, 0.803], index: [0.452, 0.748, 0.224, -0.124], middle: [0.441, 0.881, 0.625, 0.023], centre: [-0.085, -0.0486, 0.0153], up: [0.525, 0.797, -0.299], across: [-0.771, 0.297, -0.563] },
  { half: 0.016, thumb: [0.285, -0.282, 0.556, -0.36, 0.795], index: [0.418, 0.736, 0.22, -0.124], middle: [0.419, 0.841, 0.593, 0.02], centre: [-0.0851, -0.0494, 0.0164], up: [0.534, 0.789, -0.303], across: [-0.782, 0.324, -0.533] },
  { half: 0.02, thumb: [0.301, -0.212, 0.56, -0.374, 0.75], index: [0.368, 0.615, 0.371, -0.119], middle: [0.377, 0.776, 0.555, 0.012], centre: [-0.0865, -0.0492, 0.0177], up: [0.538, 0.786, -0.305], across: [-0.791, 0.346, -0.504] },
  { half: 0.024, thumb: [0.278, -0.068, 0.574, -0.515, 0.721], index: [0.303, 0.662, 0.401, -0.103], middle: [0.356, 0.78, 0.473, 0.048], centre: [-0.085, -0.0496, 0.0204], up: [0.536, 0.792, -0.293], across: [-0.794, 0.355, -0.494] },
];

/** The other two fingers fold into the palm, out of the way. */
export const TUCKED = { ring: [0.78, 1.02, 0.55], little: [0.86, 1.08, 0.6] } as const;
