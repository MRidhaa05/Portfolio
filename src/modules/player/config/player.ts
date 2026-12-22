/** Feel of the first-person player. Units: metres, seconds. */
export const PLAYER = {
  eyeHeight: 1.6,
  /** Collision radius around the player's feet. */
  radius: 0.25,
  walkSpeed: 2.4,
  /** Crouched: lower eyes (matches your avatar's crouch) and a slow sneak. */
  crouchEyeHeight: 1.2,
  crouchSpeed: 1.2,
  runSpeed: 4.6,
  /** Upward speed on jump; peak height ≈ jumpSpeed² / (2 × gravity) ≈ 0.75 m. */
  jumpSpeed: 5.2,
  gravity: 18,
  /** How quickly you reach full speed (higher = snappier). */
  groundAcceleration: 12,
  airAcceleration: 3,
  /** Ledges lower than this are walked up without jumping. */
  stepHeight: 0.22,
  fov: 70,
  /** Max distance to show "Press E" on an object. */
  interactDistance: 2.4,
  headBob: { walk: 0.025, run: 0.045 },

} as const;
