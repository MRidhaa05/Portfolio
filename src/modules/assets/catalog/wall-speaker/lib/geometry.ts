import * as THREE from "three";
import { createParts } from "../../../lib/parts";

/** Metres, `depth` from the wall to the front. Origin = centre of the speaker, on the wall, facing +Z. */
export const WALL_SPEAKER = { width: 0.25, height: 0.72, depth: 0.215 } as const;

/** Gap behind the cabinet, where the bracket is. */
const GAP = 0.025;
const BOARD = 0.016;
const { width: W, height: H, depth: D } = WALL_SPEAKER;
/** The black front panel sits just behind the walnut edge. */
const FRONT = D - 0.008;

const TWEETER = { y: 0.255, radius: 0.052 };
const WOOFERS = [0.105, -0.085];
const WOOFER = 0.084;
const PORT = { y: -0.245, radius: 0.034 };
/** Everything screwed to the front: [height, radius of the screw circle, screws]. */
const FIXINGS: [number, number, number][] = [[TWEETER.y, 0.0455, 4], ...WOOFERS.map((y): [number, number, number] => [y, 0.0785, 6])];

/** The cabinet: four walnut boards around the front panel. */
export function createCabinet() {
  const wood = createParts(31);
  const depth = D - GAP;
  const z = GAP + depth / 2;
  for (const s of [-1, 1]) {
    wood.board([BOARD, H, depth], [s * (W / 2 - BOARD / 2), 0, z], 0.004);
    wood.board([W - BOARD * 2 + 0.002, BOARD, depth], [0, s * (H / 2 - BOARD / 2), z], 0.004);
  }
  return wood.merge();
}

/** Black parts: front and back panels, rubber surrounds, tweeter plate, bass port and wall bracket. */
export function createBlackParts() {
  const black = createParts();
  const inner: [number, number] = [W - BOARD * 2 + 0.001, H - BOARD * 2 + 0.001];
  black.box([...inner, 0.012], [0, 0, FRONT - 0.006]);
  black.box([...inner, 0.01], [0, 0, GAP + 0.012]);
  // Bracket: a plate on the wall and an arm to the cabinet.
  black.box([0.11, 0.2, 0.006], [0, 0, 0.004]);
  black.box([0.06, 0.12, GAP], [0, 0, GAP / 2 + 0.002]);

  for (const y of WOOFERS) black.add(new THREE.TorusGeometry(0.0635, 0.0075, 10, 40), [0, y, FRONT + 0.001]);
  // Tweeter plate, dished towards the dome.
  black.turned([[TWEETER.radius, 0], [TWEETER.radius - 0.002, 0.004], [0.039, 0.004], [0.03, 0.0015], [0.016, 0.0008]], [0, TWEETER.y, FRONT]);
  // Port: a flared lip around a hole (the hole is the black disc in the middle).
  black.turned([[PORT.radius + 0.008, 0], [PORT.radius + 0.005, 0.004], [PORT.radius, 0.0045], [PORT.radius - 0.006, 0.001], [0, 0.0008]], [0, PORT.y, FRONT]);
  return black.merge();
}

/** The woofers' cones. */
export function createCones() {
  const cones = createParts();
  for (const y of WOOFERS) cones.turned([[0.059, 0.004], [0.042, 0.0022], [0.022, 0.0006]], [0, y, FRONT]);
  return cones.merge();
}

/** Bare metal: trim rings, screws and the badge. */
export function createMetal() {
  const metal = createParts();
  for (const y of WOOFERS) metal.turned([[WOOFER, 0], [WOOFER - 0.001, 0.005], [0.074, 0.005], [0.0705, 0.002]], [0, y, FRONT]);
  for (const [y, radius, count] of FIXINGS) {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) / count) * Math.PI * 2;
      metal.turned([[0.0032, 0], [0.0028, 0.0018], [0, 0.0018]], [Math.cos(a) * radius, y + Math.sin(a) * radius, FRONT + 0.0046], 8);
    }
  }
  metal.box([0.044, 0.007, 0.003], [0, -H / 2 + BOARD + 0.022, FRONT + 0.001], 0.001);
  return metal.merge();
}

/** Copper: the tweeter's dome and the bullets in the middle of the woofers. */
export function createCopper() {
  const copper = createParts();
  copper.turned([[0.0165, 0.001], [0.0145, 0.006], [0.01, 0.0095], [0.005, 0.011], [0, 0.0115]], [0, TWEETER.y, FRONT], 28);
  for (const y of WOOFERS) copper.turned([[0.0215, 0.0004], [0.018, 0.0075], [0.012, 0.0125], [0.005, 0.0155], [0, 0.016]], [0, y, FRONT], 28);
  return copper.merge();
}
