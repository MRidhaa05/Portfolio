import type { VRM, VRMHumanBoneName } from "@pixiv/three-vrm";
import * as THREE from "three";
import type { AvatarHandAim, AvatarHands, AvatarMotion, AvatarPosture, AvatarReach, AvatarView } from "../model/types";
import { TUCKED } from "../config/grip";
import { Gesture, pinchPose } from "./gesture";
import { legAngles, strideLength, type LegAngles } from "./gait";

/**
 * Procedural body animation for any VRM (no animation files needed).
 *
 * Works on VRM's normalised humanoid rig (model faces +Z, T-pose = zeros):
 *  - a natural relaxed stance (weight on one leg, arms close to the body);
 *  - walk / run / jump cycles for the legs, hips and torso;
 *  - arms driven by springs joint by joint (shoulder → elbow → wrist →
 *    fingers), so each part swings, lags and settles like a real limb;
 *  - two-bone IK so the right hand can pick things up between its fingertips and carry
 *    them (e.g. chess pieces; see gesture.ts), with the upper body leaning in to reach.
 * Clothes and hair are simulated separately by the VRM's spring bones.
 */

const { clamp, damp, smoothstep } = THREE.MathUtils;
const euler = new THREE.Euler();
const qTarget = new THREE.Quaternion();
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const S = new THREE.Vector3();
const E = new THREE.Vector3();
const H = new THREE.Vector3();
const T = new THREE.Vector3();
const T2 = new THREE.Vector3();
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const qc = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;

/** The joints of the two fingers that stay folded while picking something up, and the room they like (metres). */
const TUCKED_JOINTS = ["rightRingIntermediate", "rightRingDistal", "rightLittleIntermediate", "rightLittleDistal"] as const;
const FINGER_ROOM = 0.012;

/** Sitting at a desk (radians / fractions). */
const SEATED = {
  /** Hips drop by this fraction of the thigh length (thighs end up level). */
  drop: 0.95,
  hip: 1.5,
  lean: 0.14,
  // Arms resting with the hands on the thighs (at a desk, IK puts them on the keyboard and mouse).
  armForward: -0.32,
  armSpread: 1.36,
  elbow: 0.95,
  /** Turns the forearms so the palms face down onto the keyboard. */
  forearmTwist: 0,
};

/** Resting hand shape (radians), from hand-anatomy references on the resting finger cascade. */
/** Deadlift set-up at the bottom: how deep the knees bend (crouch 0–1) and how far the torso hinges forward. */
const LIFT = { crouch: 0.72, hinge: 0.95 } as const; // shoulders just ahead of the bar, arms hanging straight down to it

const HAND = {
  /** Knuckle bend per finger: index … little. */
  cascade: [0.2, 0.28, 0.36, 0.44],
  /** Closes the gaps between fingers (VRoid hands are modelled spread). */
  together: [0.12, 0.02, -0.06, -0.14],
  thumb: { tuck: 0.35, across: 0.3, bend: 0.35 },
};
type Side = "left" | "right";

/** Damped spring (mass 1). Slightly under-damped settings give natural overshoot. */
class Spring {
  x = 0;
  v = 0;
  /** `force`: extra acceleration from outside (inertia, gravity…). */
  step(target: number, stiffness: number, damping: number, dt: number, force = 0) {
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.v += (stiffness * (target - this.x) - damping * this.v + force) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/**
 * "Ragdoll" layer: tracks how the whole body moves through the world (velocity,
 * acceleration, turning, landings) so loose parts can react to it physically —
 * arms lag behind when you set off and swing on when you stop, the torso and head
 * sway, and landings compress the body. Muscles (springs) pull everything back.
 */
class BodyDynamics {
  private pos = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private started = false;
  private yaw = 0;
  private yawRate = 0;
  private wasGrounded = true;
  /** Body-local acceleration: forward (+ = speeding up forwards), side (+ = towards the left arm), up. */
  accForward = 0;
  accSide = 0;
  accUp = 0;
  yawAcc = 0;
  /** Downward speed at the moment of a landing (0 otherwise). */
  landing = 0;
  /** Horizontal speed (m/s) and vertical velocity (m/s, + = up). */
  speed = 0;
  vy = 0;
  torso = new Spring(); // forward/back sway of the upper body
  torsoSide = new Spring(); // side sway
  head = new Spring(); // head nod lag
  crouch = new Spring(); // landing compression

  update(root: THREE.Object3D, grounded: boolean, dt: number, velocity?: { x: number; y: number; z: number }) {
    root.getWorldPosition(v1);
    root.getWorldQuaternion(qa);
    euler.setFromQuaternion(qa, "YXZ");
    const yaw = euler.y;
    if (!this.started || v1.distanceTo(this.pos) > 0.6) {
      // First frame or teleported (e.g. to the chess table): no fake forces.
      this.pos.copy(v1);
      this.vel.set(0, 0, 0);
      this.yaw = yaw;
      this.yawRate = 0;
      this.started = true;
    }
    // New velocity: from the driver if it knows it (first person: the camera swinging
    // the body around as you look doesn't count), otherwise measured.
    if (velocity) v2.set(velocity.x, velocity.y, velocity.z);
    else v2.subVectors(v1, this.pos).divideScalar(dt);
    if (v2.length() > 9) v2.setLength(9); // a frame hitch can inflate a measured speed
    // Acceleration (world). After a long frame (dt is capped, so it can't be trusted)
    // we don't invent forces.
    if (dt > 0.09) v3.set(0, 0, 0);
    else v3.subVectors(v2, this.vel).divideScalar(dt);
    // Smooth a little: raw per-frame differences are noisy.
    const k = 1 - Math.exp(-14 * dt);
    this.landing = !this.wasGrounded && grounded ? Math.max(0, -this.vel.y) : 0;
    this.vel.lerp(v2, 1 - Math.exp(-30 * dt));
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.vy = this.vel.y;
    this.pos.copy(v1);
    this.wasGrounded = grounded;

    const forward = v2.set(Math.sin(yaw), 0, Math.cos(yaw));
    const left = v1.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const clampAcc = (a: number) => clamp(a, -9, 9);
    this.accForward += (clampAcc(v3.dot(forward)) - this.accForward) * k;
    this.accSide += (clampAcc(v3.dot(left)) - this.accSide) * k;
    this.accUp += (clampAcc(v3.y) - this.accUp) * k;
    let dYaw = yaw - this.yaw;
    if (dYaw > Math.PI) dYaw -= Math.PI * 2;
    if (dYaw < -Math.PI) dYaw += Math.PI * 2;
    const yawRate = dYaw / dt;
    this.yawAcc += (clamp((yawRate - this.yawRate) / dt, -60, 60) - this.yawAcc) * k;
    this.yawRate = yawRate;
    this.yaw = yaw;
  }
}

/** Steps a spring and keeps it inside the joint's range (like a ligament stopping it). */
function clampSpring(spring: Spring, min: number, max: number, ...args: Parameters<Spring["step"]>) {
  const x = spring.step(...args);
  if (x < min || x > max) {
    spring.x = clamp(x, min, max);
    spring.v *= -0.2; // a soft bounce off the end of the range
  }
  return spring.x;
}

/** Per-arm physical state: each joint is its own spring and reacts to the one above it. */
class ArmRig {
  swing = new Spring(); // shoulder: forward/back pendulum
  spread = new Spring(); // shoulder: away from the body
  elbow = new Spring(); // elbow flex
  wrist = new Spring(); // wrist flop
  curl = new Spring(); // finger curl
}

export interface AnimatorInput {
  view: AvatarView;
  posture: AvatarPosture;
  /** Height of what the feet rest on while seated (world metres), e.g. a rug. */
  floor?: number;
  motion: AvatarMotion | null;
  reach: AvatarReach | null;
  /** World points for the wrists to rest on (e.g. keyboard and mouse while seated, or the bar). */
  hands: AvatarHands | null;
  /** Deadlift depth: 1 = bar on the floor, 0 = lockout; null when not lifting. */
  lift?: number | null;
  /** Hand angles while lifting (dumbbells); null = overhand grip on a bar. */
  liftGrip?: { left: AvatarHandAim; right: AvatarHandAim } | null;
  /** Filled in with the shoulder joints' world positions while lifting. */
  shoulders?: { left: [number, number, number]; right: [number, number, number] } | null;
  /** World point to look at (null = straight ahead). */
  gaze?: THREE.Vector3 | null;
  time: number;
  dt: number;
}

export interface Animator {
  update(input: AnimatorInput): void;
}

/**
 * Leg angles for a crouch of depth `amount` (0 = standing, 1 = deep squat), solved on a
 * rigid two-bone leg (thigh `a`, shin `b`) with the foot flat and planted:
 * the shin tilts forward by the ankle angle (limited like a real ankle), the knee sits at
 * the shin's top, and the thigh reaches from the knee to the lowered hip. Returns joint
 * angles (radians), how far the hips drop and move back, and the balancing torso lean.
 */
function crouchLegs(amount: number, a: number, b: number) {
  if (amount <= 0.0001) return { hip: 0, knee: 0, ankle: 0, drop: 0, back: 0, lean: 0 };
  const hipHeight = (a + b) * (1 - amount * 0.45); // hip joint above the ankle
  const ankle = Math.min(0.5, amount * 0.55); // shin tilt = ankle dorsiflexion (real limit ~30°)
  const kneeX = Math.sin(ankle) * b; // knee ahead of the ankle
  const kneeY = Math.cos(ankle) * b;
  const rise = Math.min(a, hipHeight - kneeY); // thigh's vertical span
  const hipX = kneeX - Math.sqrt(Math.max(0, a * a - rise * rise)); // hip behind the knee
  const thigh = Math.atan2(kneeX - hipX, rise); // thigh tilt from vertical = hip flexion
  return {
    hip: thigh,
    knee: thigh + ankle, // the knee closes by both tilts
    ankle,
    drop: a + b - hipHeight,
    back: Math.max(0, -hipX) * 0.8, // pelvis back over the heels
    lean: thigh * 0.42, // chest forward so the centre of mass stays over the feet
  };
}

/** Joint angles that make a leg (thigh `a`, shin `b`) `less` shorter, with the foot flat right below the hip. */
function shorterLeg(less: number, a: number, b: number) {
  const span = a + b - Math.max(0, less);
  const angle = (near: number, far: number) => Math.acos(clamp((near * near + span * span - far * far) / (2 * near * span), -1, 1));
  const hip = angle(a, b);
  const ankle = angle(b, a);
  return { hip, knee: hip + ankle, ankle };
}

export function createAnimator(vrm: VRM, pitchFollow: number): Animator {
  // VRM 0.x rigs face -Z and are turned 180° on load, which mirrors X and Z rotations.
  const mirror = vrm.meta.metaVersion === "0" ? -1 : 1;
  const bone = (name: VRMHumanBoneName) => vrm.humanoid.getNormalizedBoneNode(name);
  // The model is shared, so the last avatar on screen may have left it mid-pose (e.g.
  // sitting, hips lowered). Start from the true rest pose; otherwise the hips height
  // measured below is wrong for good and you walk around with your feet in the floor.
  vrm.humanoid.resetNormalizedPose();
  const hips = bone("hips");
  const hipsRestY = hips?.position.y ?? 0;
  const hipsRestX = hips?.position.x ?? 0;
  const hipsRestZ = hips?.position.z ?? 0;
  const arms: Record<Side, ArmRig> = { left: new ArmRig(), right: new ArmRig() };
  const s = { lift: 0, crouch: 0, handsOn: 0, seat: 0, stride: 0, air: 0, rising: 0, gait: 0, gaitPhase: 0, lean: 0, reachLean: 0, gaze: 0, gazeYaw: 0, gazePitch: 0, shoulder: 0, idlePhase: Math.random() * 10 };
  // Segment lengths (rig units), so a crouch bends hips, knees and ankles in proportion
  // and the feet stay on the floor.
  const thighLength = bone("leftLowerLeg")?.position.length() ?? 0.4;
  const shinLength = bone("leftFoot")?.position.length() ?? 0.4;
  // The same two bones as they really lie (they aren't quite straight below each other).
  const thighBone = bone("leftLowerLeg")?.position.clone() ?? new THREE.Vector3(0, -0.4, 0);
  const shinBone = bone("leftFoot")?.position.clone() ?? new THREE.Vector3(0, -0.4, 0);
  const shinTilt = Math.atan2(shinBone.z * mirror, -shinBone.y);
  const hipWidth = Math.abs(bone("leftUpperLeg")?.position.x ?? 0.09); // from the middle
  const legs: Record<Side, LegAngles> = { left: { hip: 0, knee: 0, ankle: 0 }, right: { hip: 0, knee: 0, ankle: 0 } };
  const body = new BodyDynamics();

  /** Ease a bone towards a target rotation (k = responsiveness). */
  function pose(name: VRMHumanBoneName, x: number, y: number, z: number, dt: number, k = 14, order: THREE.EulerOrder = "XYZ") {
    const node = bone(name);
    if (!node) return;
    qTarget.setFromEuler(euler.set(x * mirror, y, z * mirror, order));
    node.quaternion.slerp(qTarget, 1 - Math.exp(-k * dt));
  }

  /** Set a bone directly (arm joints are already smoothed by their springs). */
  function set(name: VRMHumanBoneName, x: number, y: number, z: number, order: THREE.EulerOrder = "XYZ") {
    const node = bone(name);
    if (node) node.quaternion.setFromEuler(euler.set(x * mirror, y, z * mirror, order));
  }

  /**
   * Relaxed hand ("finger flexion cascade"): each finger is a little more bent than the
   * one before it, index → little; the middle knuckle bends most; fingers lie together;
   * the thumb rests along the side of the index finger. `amount` 1 = relaxed, ~2 = grip.
   */
  function fingers(side: Side, amount: number) {
    const flex = side === "left" ? -1 : 1; // finger flexion is -Z on the left, +Z on the right
    const out = -flex; // +1 for the left hand
    for (let i = 0; i < FINGERS.length; i++) {
      const f = FINGERS[i];
      const base = HAND.cascade[i] * amount;
      const together = out * HAND.together[i];
      set(`${side}${f}Proximal` as VRMHumanBoneName, 0, together, flex * base);
      set(`${side}${f}Intermediate` as VRMHumanBoneName, 0, 0, flex * Math.min(base * 1.5, 1.6));
      set(`${side}${f}Distal` as VRMHumanBoneName, 0, 0, flex * Math.min(base * 0.9, 1.1));
    }
    const t = HAND.thumb;
    set(`${side}ThumbMetacarpal` as VRMHumanBoneName, t.tuck, out * t.across, 0);
    set(`${side}ThumbProximal` as VRMHumanBoneName, t.bend * 0.4 * amount, out * t.bend * 0.3, flex * t.bend * 0.3 * amount);
    set(`${side}ThumbDistal` as VRMHumanBoneName, t.bend * 0.5 * amount, out * t.bend * 0.4 * amount, flex * t.bend * 0.2 * amount);
  }

  /**
   * Power grip round a handle or bar (~3 cm thick): every finger wraps right round it —
   * knuckles ~1 rad, middle joints ~1.4, tips ~0.8 — and the thumb closes over the
   * fingers from the other side, so the fist actually holds the object.
   */
  function fist(side: Side) {
    const flex = side === "left" ? -1 : 1;
    const out = -flex;
    for (let i = 0; i < FINGERS.length; i++) {
      const f = FINGERS[i];
      set(`${side}${f}Proximal` as VRMHumanBoneName, 0, out * HAND.together[i] * 0.6, flex * (0.95 + i * 0.05));
      set(`${side}${f}Intermediate` as VRMHumanBoneName, 0, 0, flex * (1.3 + i * 0.06));
      set(`${side}${f}Distal` as VRMHumanBoneName, 0, 0, flex * (0.7 + i * 0.05));
    }
    set(`${side}ThumbMetacarpal` as VRMHumanBoneName, 0.6, out * 0.55, flex * 0.15);
    set(`${side}ThumbProximal` as VRMHumanBoneName, 0.35, out * 0.35, flex * 0.45);
    set(`${side}ThumbDistal` as VRMHumanBoneName, 0.3, out * 0.3, flex * 0.55);
  }

  /**
   * Centre of the closed fist — where a handle sits — in world space: halfway between
   * the knuckle line and the curled finger joints wrapped round the far side of it.
   */
  function fistCentre(side: Side, out: THREE.Vector3) {
    out.set(0, 0, 0);
    let n = 0;
    for (const f of FINGERS) {
      const knuckle = bone(`${side}${f}Proximal` as VRMHumanBoneName);
      const tip = bone(`${side}${f}Distal` as VRMHumanBoneName);
      if (!knuckle || !tip) continue;
      out.add(knuckle.getWorldPosition(fistA)).add(tip.getWorldPosition(fistB));
      n += 2;
    }
    if (!n) return false;
    out.multiplyScalar(1 / n);
    return true;
  }
  const fistA = new THREE.Vector3();
  const fistB = new THREE.Vector3();
  const fistC = new THREE.Vector3();
  const wristW = new THREE.Vector3();
  const qHand = new THREE.Quaternion();

  // Right hand's own axes in its rest (T-pose) frame, measured from the skeleton:
  // fingers point from the wrist to the middle knuckle; the thumb sits to one side.
  const handAxes = (["left", "right"] as const).reduce(
    (axes, side) => {
      const middle = bone(`${side}MiddleProximal`);
      const thumb = bone(`${side}ThumbMetacarpal`) ?? bone(`${side}ThumbProximal`);
      if (!middle || !thumb) return axes;
      const finger = middle.position.clone().normalize();
      const across = thumb.position.clone().addScaledVector(finger, -thumb.position.dot(finger)).normalize();
      // Mirror-image hands: the palm is on opposite sides of finger × thumb.
      const palm = new THREE.Vector3().crossVectors(finger, across).multiplyScalar(side === "right" ? -1 : 1).normalize();
      const basis = new THREE.Matrix4().makeBasis(finger, palm, new THREE.Vector3().crossVectors(finger, palm));
      axes[side] = { inverse: new THREE.Quaternion().setFromRotationMatrix(basis).invert() };
      return axes;
    },
    {} as Partial<Record<Side, { inverse: THREE.Quaternion }>>,
  );
  const handWorld = new THREE.Quaternion();
  const basisM = new THREE.Matrix4();
  const fW = new THREE.Vector3();
  const nW = new THREE.Vector3();
  const cW = new THREE.Vector3();
  /** Gives `node` the world rotation `q`, blended by `weight`. */
  function setWorldRotation(node: THREE.Object3D, q: THREE.Quaternion, weight: number) {
    node.parent!.getWorldQuaternion(qc).invert();
    qb.copy(qc).multiply(q);
    node.quaternion.slerp(qb, weight);
    node.updateWorldMatrix(false, true);
  }

  /** Hand gripping a bar overhand, arm hanging: fingers down (a little forward), palm towards the body. */
  function gripRotation(side: Side, forward: THREE.Vector3, out: THREE.Quaternion) {
    const axes = handAxes[side];
    if (!axes) return false;
    fW.copy(forward).multiplyScalar(0.2).addScaledVector(UP, -0.98).normalize();
    nW.copy(forward).multiplyScalar(-0.98).addScaledVector(UP, -0.2).normalize();
    cW.crossVectors(fW, nW);
    out.setFromRotationMatrix(basisM.makeBasis(fW, nW, cW)).multiply(axes.inverse);
    return true;
  }

  /** Hand turned to given world directions: where the fingers point and which way the palm faces. */
  function aimedRotation(side: Side, aim: AvatarHandAim, out: THREE.Quaternion) {
    const axes = handAxes[side];
    if (!axes) return false;
    fW.set(...aim.fingers).normalize();
    nW.set(...aim.palm);
    nW.addScaledVector(fW, -nW.dot(fW)).normalize();
    cW.crossVectors(fW, nW);
    out.setFromRotationMatrix(basisM.makeBasis(fW, nW, cW)).multiply(axes.inverse);
    return true;
  }

  /** Hand flat on a surface (keyboard, mouse): fingers forward and a little down, palm down. */
  function restingHandRotation(side: Side, forward: THREE.Vector3, out: THREE.Quaternion) {
    const axes = handAxes[side];
    if (!axes) return false;
    fW.copy(forward).multiplyScalar(0.96).addScaledVector(UP, -0.28).normalize();
    nW.copy(forward).multiplyScalar(-0.28).addScaledVector(UP, -0.96).normalize();
    cW.crossVectors(fW, nW);
    out.setFromRotationMatrix(basisM.makeBasis(fW, nW, cW)).multiply(axes.inverse);
    return true;
  }

  // --- Picking things up -------------------------------------------------
  let gesture: Gesture | null = null;
  /** Which way the hand points (radians about the vertical), eased from one thing to the next. */
  let heading: number | null = null;
  /** How far it is turned from that to spare a neighbour (kept, if it can be, while holding something). */
  let turned = 0;
  /** Where the tucked-away fingers are, seen from the pinch point with the hand pointing along +Z. */
  let tucked: THREE.Vector3[] = [];
  const HAND_X = new THREE.Vector3(-1, 0, 0); // the fingers' direction in the hand's own space
  const across = new THREE.Vector3(1, 0, 0);
  const held = new THREE.Vector3();
  const wristGoal = new THREE.Vector3();
  const homeAt = new THREE.Vector3();
  const localUp = new THREE.Vector3();
  const localAhead = new THREE.Vector3();
  const localSide = new THREE.Vector3();
  const localAcross = new THREE.Vector3();
  const worldBasis = new THREE.Matrix4();
  const localBasis = new THREE.Matrix4();
  const handScale = new THREE.Vector3();

  /** Thumb, index and middle fingertips `half` × 2 apart; the other two tucked away. */
  function pinchFingers(half: number, weight: number) {
    const shape = pinchPose(half);
    const turn = (name: string, x: number, y: number, z: number) => {
      const node = bone(`right${name}` as VRMHumanBoneName);
      node?.quaternion.slerp(qTarget.setFromEuler(euler.set(x * mirror, y, z * mirror, "XYZ")), weight);
    };
    const [tx, ty, tz, t2, t3] = shape.thumb;
    turn("ThumbMetacarpal", tx, ty, tz);
    turn("ThumbProximal", 0, t2, 0);
    turn("ThumbDistal", 0, t3, 0);
    for (const [name, [a, b, c, spread]] of [["Index", shape.index], ["Middle", shape.middle]] as const) {
      turn(`${name}Proximal`, 0, spread, a);
      turn(`${name}Intermediate`, 0, 0, b);
      turn(`${name}Distal`, 0, 0, c);
    }
    for (const [name, [a, b, c]] of [["Ring", TUCKED.ring], ["Little", TUCKED.little]] as const) {
      turn(`${name}Proximal`, 0, 0, a);
      turn(`${name}Intermediate`, 0, 0, b);
      turn(`${name}Distal`, 0, 0, c);
    }
    return shape;
  }

  /** Where the fingertips meet for this hand shape, with the hand where it is now. */
  function pinchPoint(hand: THREE.Object3D, centre: number[], out: THREE.Vector3) {
    return hand.localToWorld(out.set(centre[0] * mirror, centre[1], centre[2] * mirror));
  }

  /**
   * Arm and hand for the gesture: the hand hangs over the thing at the angle the grip was
   * solved for (so its axis stays upright), turned to point the way the arm comes from.
   * Something flat is taken across its thin side.
   */
  function reachWith(g: Gesture, dt: number) {
    const upper = bone("rightUpperArm");
    const hand = bone("rightHand");
    if (!upper || !hand) return;
    const shape = pinchFingers(g.half, g.weight);
    hips?.updateWorldMatrix(true, true);
    upper.getWorldPosition(S);

    localUp.set(shape.up[0] * mirror, shape.up[1], shape.up[2] * mirror).normalize();
    localAhead.copy(HAND_X).multiplyScalar(mirror).addScaledVector(localUp, -localUp.dot(HAND_X) * mirror).normalize();
    localSide.crossVectors(localAhead, localUp);
    localAcross.set(shape.across[0] * mirror, shape.across[1], shape.across[2] * mirror);
    /** Angle from the way the hand points to the way it squeezes. */
    const squeeze = Math.atan2(-localAcross.dot(localSide), localAcross.dot(localAhead));

    let want = Math.atan2(g.goal.x - S.x, g.goal.z - S.z);
    heading ??= want; // it leaves the table straight, and turns on the way
    const thin = g.phase === "home" || g.phase === "rise" ? undefined : g.step?.thin;
    if (thin) {
      let off = Math.atan2(thin[0], thin[1]) - (want + squeeze);
      off -= Math.round(off / Math.PI) * Math.PI; // either way round is fine
      want += clamp(off, -1.15, 1.15);
    }
    // Turned a little either way if that keeps the ring and little fingers off a neighbour.
    const room = g.step?.room;
    if (g.phase === "open" || g.phase === "rise") want = heading; // straight out again
    else if (!thin && room && tucked.length) {
      let best = -Infinity;
      let turn = 0;
      for (let i = 0; i <= 14; i++) {
        const off = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.12;
        let least = 1;
        for (const p of tucked) {
          v1.copy(p).applyAxisAngle(UP, want + off).add(g.goal);
          least = Math.min(least, room(v1.x, v1.y, v1.z));
        }
        const score = Math.min(least, FINGER_ROOM) - (g.engaged ? Math.abs(off - turned) * 0.012 : Math.abs(off) * 0.004);
        if (score > best) [best, turn] = [score, off];
      }
      turned = turn;
      want += turn;
    }
    // Never turn while the fingers are around something flat.
    if (!(g.engaged && g.step?.thin)) {
      const off = want - heading;
      heading += (off - Math.round(off / (2 * Math.PI)) * 2 * Math.PI) * (1 - Math.exp(-9 * dt));
    }

    fW.set(Math.sin(heading), 0, Math.cos(heading));
    worldBasis.makeBasis(fW, UP, nW.crossVectors(fW, UP));
    localBasis.makeBasis(localAhead, localUp, localSide);
    handWorld.setFromRotationMatrix(worldBasis.multiply(localBasis.transpose()));
    across.copy(localAcross).applyQuaternion(handWorld).setY(0).normalize();

    // Put the wrist where the fingertips land on the point. A second pass takes out what
    // the first one's rounding (and the turn of the hand) leaves.
    hand.getWorldScale(handScale);
    wristGoal.set(shape.centre[0] * mirror, shape.centre[1], shape.centre[2] * mirror).multiplyScalar(handScale.x).applyQuaternion(handWorld).negate().add(g.point);
    // (Near its rest the elbow hangs below the edge of the table, in front of it.)
    const elbowFloor = wristGoal.y - 0.03 - (1 - g.weight) * 0.3;
    for (let pass = 0; pass < 2; pass++) {
      solveArm("right", pass ? 1 : g.weight, wristGoal, elbowFloor);
      setWorldRotation(hand, handWorld, pass ? 1 : g.weight);
      if (g.weight < 1) break;
      wristGoal.add(g.point).sub(pinchPoint(hand, shape.centre, held));
    }
    if (g.weight === 1 && !tucked.length) {
      pinchPoint(hand, shape.centre, held);
      tucked = TUCKED_JOINTS.flatMap((name) => {
        const node = bone(name);
        return node ? [node.getWorldPosition(new THREE.Vector3()).sub(held).applyAxisAngle(UP, -heading!)] : [];
      });
    }
    if (g.holding) g.step?.hold(pinchPoint(hand, shape.centre, held));
  }

  let armLengthCache = 0;
  /** Shoulder → wrist length of the right arm (world units, measured once). */
  function armLength() {
    if (armLengthCache) return armLengthCache;
    const upper = bone("rightUpperArm");
    const lower = bone("rightLowerArm");
    const hand = bone("rightHand");
    if (!upper || !lower || !hand) return 0.5;
    armLengthCache = upper.getWorldPosition(S).distanceTo(lower.getWorldPosition(E)) + E.distanceTo(hand.getWorldPosition(H));
    return armLengthCache;
  }

  /** Rotate `node` (in world space) so the direction `from → current` points along `desired`. */
  function aim(node: THREE.Object3D, current: THREE.Vector3, desired: THREE.Vector3, weight: number) {
    if (current.lengthSq() < 1e-8 || desired.lengthSq() < 1e-8) return;
    qa.setFromUnitVectors(current.normalize(), desired.normalize()); // world-space delta
    node.getWorldQuaternion(qb);
    qb.premultiply(qa); // desired world rotation
    node.parent!.getWorldQuaternion(qc).invert();
    qb.premultiply(qc); // → local
    node.quaternion.slerp(qb, weight);
    node.updateWorldMatrix(false, true);
  }

  /**
   * Analytic two-bone IK for an arm: wrist to `W`, elbow pointing down/back/out, but not
   * below `floor` (reaching over a table, it swings out to the side instead).
   */
  function solveArm(side: Side, weight: number, W: THREE.Vector3, floor = -Infinity) {
    const upper = bone(`${side}UpperArm`);
    const lower = bone(`${side}LowerArm`);
    const hand = bone(`${side}Hand`);
    const otherUpper = bone(side === "right" ? "leftUpperArm" : "rightUpperArm");
    if (!upper || !lower || !hand || !otherUpper || weight <= 0) return;
    upper.updateWorldMatrix(true, true);
    upper.getWorldPosition(S);
    lower.getWorldPosition(E);
    hand.getWorldPosition(H);
    const a = S.distanceTo(E);
    const b = E.distanceTo(H);
    const d = clamp(S.distanceTo(W), 0.02, a + b - 0.002);

    // Body frame: out = from the other shoulder to this one, forward from the shoulder line.
    otherUpper.getWorldPosition(v1);
    const out = v2.subVectors(S, v1).setY(0).normalize();
    const forward = v3.crossVectors(UP, out).multiplyScalar(side === "right" ? 1 : -1).normalize();
    const pole = new THREE.Vector3().addScaledVector(out, 0.4).addScaledVector(UP, -1).addScaledVector(forward, -0.5).normalize();

    const u = new THREE.Vector3().subVectors(W, S).normalize();
    const poleOnPlane = pole.addScaledVector(u, -pole.dot(u)).normalize();
    const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const A = Math.acos(cosA);
    const lowest = S.y + u.y * a * Math.cos(A) + poleOnPlane.y * a * Math.sin(A);
    if (lowest < floor) {
      // Swing the elbow round the shoulder–wrist line, outwards, until it's high enough.
      const swing = new THREE.Vector3().crossVectors(u, poleOnPlane);
      if (swing.dot(out) < 0) swing.negate();
      const [down, aside] = [poleOnPlane.y, swing.y];
      const need = (floor - S.y - u.y * a * Math.cos(A)) / Math.max(a * Math.sin(A), 1e-4);
      const reachable = Math.hypot(down, aside);
      const turn = Math.atan2(aside, down) - Math.acos(clamp(need / Math.max(reachable, 1e-4), -1, 1));
      poleOnPlane.multiplyScalar(Math.cos(turn)).addScaledVector(swing, Math.sin(turn));
    }
    const upperDir = u.clone().multiplyScalar(Math.cos(A)).addScaledVector(poleOnPlane, Math.sin(A));

    aim(upper, v1.subVectors(E, S), upperDir, weight);
    lower.getWorldPosition(E);
    hand.getWorldPosition(H);
    aim(lower, v1.subVectors(H, E), v3.subVectors(W, E), weight);
  }

  return {
    update({ view, posture, motion, reach, hands, lift = null, liftGrip = null, shoulders = null, gaze = null, floor = 0, time, dt }) {
      if (dt <= 0) return;
      const firstPerson = view === "firstPerson";

      // --- Inputs (smoothed so the body reacts with a little inertia) -------
      // --- Ragdoll layer: forces from how the whole body moves ----------------
      body.update(vrm.scene, motion?.grounded ?? true, dt, motion?.velocity);

      // --- Inputs (smoothed so the body reacts with a little inertia) -------
      // Gait follows how fast the body really moves over the ground.
      const speed = body.speed;
      s.stride = damp(s.stride, Math.max(motion?.stride ?? 0, speed / 4.6), 6, dt);
      s.air = damp(s.air, motion && !motion.grounded ? 1 : 0, 12, dt);
      s.rising = damp(s.rising, smoothstep(body.vy, -0.6, 1.2), 10, dt);
      const stride = s.stride;
      const run = smoothstep(speed, 2.8, 4.3);
      const ground = 1 - s.air;
      // Feet only step while actually moving; the phase advances with distance / stride
      // length, so the feet don't skate over the floor.
      s.gait = damp(s.gait, smoothstep(speed, 0.15, 1.1) * ground, 7, dt);
      if (ground > 0.5) s.gaitPhase = (s.gaitPhase + (speed * dt) / strideLength(speed)) % 1;
      const moving = s.gait;
      const idle = 1 - moving;
      const phaseL = s.gaitPhase; // left heel strike at 0, right at 0.5
      const TAU = Math.PI * 2;
      const t = time + s.idlePhase;
      const breathe = Math.sin(t * 1.4);
      // Sitting (on a chair, at the desk): eases in/out like lowering yourself down.
      s.seat = damp(s.seat, posture === "seated" ? 1 : 0, 5, dt);
      const seat = s.seat;
      // Upper body: leans into acceleration, sways sideways on turns and settles with overshoot.
      const torso = body.torso.step(body.accForward * 0.02, 60, 9, dt);
      const torsoSide = body.torsoSide.step(-body.accSide * 0.012, 60, 9, dt);
      // Head is loosely attached: it nods back as you set off and forward as you stop.
      const headLag = body.head.step(0, 90, 10, dt, -body.accForward * 0.9 - body.accUp * 0.25);
      // Landing: legs absorb the impact, the body dips and springs back.
      // (~0.45 rad of hip/knee/ankle fold for a full-height jump, less for a hop).
      if (body.landing > 0) body.crouch.v += Math.min(body.landing, 8) * 1.6;
      const landingDip = clamp(body.crouch.step(0, 60, 11, dt), 0, 0.65);
      // Crouching (held by the player): eased in and out like a real body, not snapped.
      s.crouch = damp(s.crouch, clamp(motion?.crouch ?? 0, 0, 1), 7, dt);
      // Deadlift: a hip hinge — knees bend a little, the hips go back and the back stays
      // flat while the chest tips forward over the bar; arms hang long to the bar.
      s.lift = damp(s.lift, lift === null ? 0 : 1, 6, dt);
      const liftDepth = lift ?? 0;
      const crouch = clamp(Math.max(s.crouch * 0.8 + landingDip * 0.9, liftDepth * LIFT.crouch), 0, 1);

      // Picking something up: where the fingertips should be this frame.
      if (reach && reach !== gesture?.reach) {
        const hand = bone("rightHand");
        if (hand) {
          vrm.scene.updateWorldMatrix(true, true);
          gesture = new Gesture(reach, pinchPoint(hand, pinchPose(0.014).centre, held).clone(), (out) => out.copy(homeAt), gesture);
          if (gesture.weight === 0) heading = null;
        }
      } else if (!reach) {
        // Called off: bring the hand home, or just drop it if he has got up.
        if (hands?.aims) gesture?.release();
        else gesture = null;
      }
      gesture?.update(dt, across);
      const reaching = gesture && gesture.phase !== "over" ? gesture : null;
      let leanTarget = 0; // keeps bending further while the hand can't get there
      const shoulder = bone("rightUpperArm");
      if (reaching && reaching.phase !== "home" && shoulder) {
        // Bend forward just enough that the wrist (above and behind the fingertips) can get
        // there, and stay down until the hand has come back from wherever it is now.
        shoulder.getWorldPosition(v1);
        let far = 0;
        for (const p of [reaching.goal, reaching.point]) {
          v2.subVectors(p, v1).setY(0).normalize();
          T.copy(p).addScaledVector(v2, -0.045);
          T.y += 0.09;
          far = Math.max(far, v1.distanceTo(T));
        }
        leanTarget = clamp(s.reachLean + (far - armLength() * 0.88) * 2.4, 0.06, 1.05);
      }
      s.shoulder = damp(s.shoulder, reaching && reaching.phase !== "home" ? clamp(leanTarget * 0.55, 0, 0.35) : 0, 5, dt);
      if (lift !== null) leanTarget = liftDepth * LIFT.hinge - (1 - liftDepth) * 0.04; // a touch of lean-back at lockout
      s.reachLean = damp(s.reachLean, leanTarget, lift !== null ? 12 : reaching ? 7 : 4, dt);

      // --- Pelvis: the gait's 3D motion of the hips -------------------------
      // Rotates forward with the swinging leg, drops on the swing side, shifts over the
      // standing foot and rises/falls twice per stride (highest mid-stance when walking,
      // lowest mid-stance when running, which has a flight phase).
      const midStance = Math.cos(TAU * (phaseL - 0.2));
      const pelvisYaw = -moving * (0.07 + 0.05 * run) * Math.cos(TAU * phaseL);
      const pelvisRoll = moving * 0.07 * (1 - 0.4 * run) * midStance;
      const sway = moving * (0.02 - 0.012 * run) * midStance;
      const rise = moving * (0.022 * (1 - run) - 0.03 * run) * Math.cos(2 * TAU * (phaseL - 0.2));

      // Landing / crouch, solved as a two-bone leg on a rigid skeleton: the hips come
      // down, the shins tip forward over the planted feet (as far as an ankle bends),
      // the thighs close the gap from knee to hip, and the pelvis moves back over the
      // heels — the torso then leans forward to keep the weight over the feet.
      const squat = crouchLegs(crouch, thighLength, shinLength);
      const weightShift = Math.sin(t * 0.35) * 0.015;
      // Standing at ease: weight on the right leg, the left hip drops and that knee gives, by
      // just enough to keep both feet flat on the floor.
      // (Not while lying in bed.)
      const uprightness = smoothstep(v1.set(0, 1, 0).applyQuaternion(vrm.scene.getWorldQuaternion(qa)).y, 0.5, 0.9);
      const standing = uprightness * idle * (1 - seat) * (1 - s.air) * (1 - smoothstep(crouch, 0, 0.12));
      const contrapposto = 0.045 * idle * (1 - 2 * standing);
      const hipRoll = (contrapposto + weightShift) * idle;
      const hipLift = { left: hipWidth * Math.sin(hipRoll), right: -hipWidth * Math.sin(hipRoll) };
      const highHip = Math.max(hipLift.left, hipLift.right);
      const GIVE = 0.0006; // no knee is ever locked straight
      // Reaching forward bends mostly at the hip joints (back stays fairly straight).
      const hipBend = s.reachLean * 0.5;
      if (hips) {
        hips.position.y = damp(hips.position.y, hipsRestY + rise * ground - s.air * 0.02 - s.reachLean * 0.03 - squat.drop - seat * thighLength * SEATED.drop - (highHip + GIVE) * standing, 20, dt);
        hips.position.z = damp(hips.position.z, hipsRestZ + (s.reachLean * 0.07 * seat - squat.back) * mirror, 20, dt);
        hips.position.x = damp(hips.position.x, hipsRestX + (sway + contrapposto * -0.15) * mirror, 10, dt);
      }
      pose("hips", hipBend + 0.06 * run * moving, pelvisYaw, pelvisRoll + hipRoll, dt, 12);

      // --- Legs: gait curves, blended with the standing pose and the jump -----
      for (const side of ["left", "right"] as const) {
        const leg = legAngles(side === "left" ? phaseL : phaseL + 0.5, run, legs[side]);
        // Standing: straight legs, the free (left) leg slightly bent and turned out.
        const relaxed = side === "left" ? 1 : 0;
        const stand = shorterLeg(highHip - hipLift[side] + GIVE, thighLength, shinLength);
        const rest = idle - standing;
        let hip = leg.hip * moving + relaxed * 0.08 * rest + stand.hip * standing;
        let knee = leg.knee * moving + (0.04 + relaxed * 0.14) * rest + stand.knee * standing;
        let ankle = leg.ankle * moving + relaxed * 0.06 * rest + stand.ankle * standing;
        // In the air: push-off (one knee drives up, the other leg trails with pointed
        // toes) while rising, then both legs reach down to catch the landing.
        if (s.air > 0.01) {
          const lead = side === "left";
          const upHip = lead ? 0.85 : 0.1;
          const upKnee = lead ? 1.35 : 0.35;
          const upAnkle = lead ? -0.2 : -0.6;
          const downHip = lead ? 0.5 : 0.38;
          const downKnee = lead ? 0.6 : 0.5;
          const downAnkle = 0.05;
          const airHip = upHip * s.rising + downHip * (1 - s.rising);
          const airKnee = upKnee * s.rising + downKnee * (1 - s.rising);
          const airAnkle = upAnkle * s.rising + downAnkle * (1 - s.rising);
          hip += (airHip - hip) * s.air;
          knee += (airKnee - knee) * s.air;
          ankle += (airAnkle - ankle) * s.air;
        }
        // Seated: thighs level on the seat, and the shins as far forward as it takes for the
        // feet to stand flat on the floor instead of in it.
        if (seat > 0.001) {
          vrm.scene.getWorldPosition(v1);
          const ground = (floor - v1.y) / vrm.scene.getWorldScale(v2).y;
          // Heights above where the ankle is when standing.
          const hipHeight = -thighBone.y - shinBone.y - thighLength * SEATED.drop - s.reachLean * 0.03 + hipLift[side];
          const kneeHeight = hipHeight + thighBone.y * Math.cos(SEATED.hip) + thighBone.z * mirror * Math.sin(SEATED.hip);
          const forward = uprightness * clamp(Math.acos(clamp((kneeHeight - ground) / shinLength, 0, 1)) - shinTilt, 0, 0.7);
          hip += (SEATED.hip - hip) * seat;
          knee += (SEATED.hip - forward - knee) * seat;
          ankle += (-forward - ankle) * seat;
        }
        hip += squat.hip;
        knee += squat.knee;
        ankle += squat.ankle;
        // Joint limits: knees and ankles only bend the ways real ones do.
        knee = clamp(knee, 0, 2.4);
        ankle = clamp(ankle, -0.8, 0.55);
        hip = clamp(hip, -0.5, 2.0);
        const outward = (side === "left" ? 1 : -1) * 0.03 * idle;
        const upright = hipRoll * standing; // the legs don't tip over with the hips
        pose(`${side}UpperLeg`, -hip - hipBend, 0, outward - upright, dt, 18);
        pose(`${side}LowerLeg`, knee, 0, 0, dt, 18);
        pose(`${side}Foot`, -ankle, 0, -outward, dt, 18);
      }

      // --- Torso and head --------------------------------------------------
      s.lean = damp(s.lean, firstPerson ? -(motion?.pitch ?? 0) * pitchFollow : 0, 8, dt);
      const lean = s.lean + s.reachLean * 0.5 + squat.lean + seat * SEATED.lean; // the other half of reaching is the hip bend
      // How far the shoulders are tipped forward in total (arms hang with gravity, so they compensate).
      const torsoPitch = hipBend + lean * 0.95 + torso + 0.04 * stride + 0.1 * run;
      // The thorax turns against the pelvis (shoulders counter the hips) and levels it.
      pose("spine", 0.04 * stride + 0.06 * run + lean * 0.45 + torso * 0.5, -pelvisYaw * 0.55, -pelvisRoll * 0.6 - hipRoll * 0.7 + torsoSide * 0.5, dt, 12);
      pose("chest", breathe * 0.015 + lean * 0.3 + torso * 0.3, -pelvisYaw * 0.45, -pelvisRoll * 0.3 + torsoSide * 0.3, dt, 12);
      pose("upperChest", breathe * 0.01 + lean * 0.2 + torso * 0.2, -pelvisYaw * 0.3, torsoSide * 0.2, dt, 12);
      if (!firstPerson) {
        // The bent spine already tips the head down; tilt it a bit more to look at the hand.
        // Bending over tips the head down a lot; lift it a bit so he looks at the board, not the floor.
        const lookDown = 0.2 * Math.min(1, s.reachLean * 3) - s.reachLean * 0.45;
        // Looking at something: turn towards it, as far as a neck goes. While picking
        // something up he watches that.
        const at = reaching ? reaching.goal : gaze;
        const chest = bone("upperChest") ?? bone("chest");
        const headBone = bone("head");
        s.gaze = damp(s.gaze, at ? 1 : 0, 4, dt);
        if (at && chest && headBone) {
          headBone.getWorldPosition(v1);
          v2.subVectors(at, v1).applyQuaternion(chest.getWorldQuaternion(qa).invert());
          v2.x *= mirror;
          v2.z *= mirror;
          s.gazeYaw = damp(s.gazeYaw, clamp(Math.atan2(v2.x, v2.z), -1, 1), 5, dt);
          // The eyes do the last part of looking down.
          s.gazePitch = damp(s.gazePitch, clamp(Math.atan2(-v2.y, Math.hypot(v2.x, v2.z)) * 0.8, -0.55, 0.75), 5, dt);
        }
        const g = s.gaze;
        const still = 1 - g * 0.7;
        pose("neck", -0.05 * run + lookDown * 0.4 * (1 - g) + s.gazePitch * 0.4 * g, pelvisYaw * 0.3 + s.gazeYaw * 0.4 * g, pelvisRoll * 0.2, dt, 7); // keeps the head steady
        pose("head", Math.sin(t * 0.33) * 0.03 * idle * still + lookDown * 0.6 * (1 - g) + s.gazePitch * 0.6 * g + headLag, Math.sin(t * 0.21) * 0.1 * idle * still + s.gazeYaw * 0.6 * g, (0.035 + Math.sin(t * 0.27) * 0.02) * idle, dt, 5);
      }

      // --- Arms: a chain of springs (shoulder → elbow → wrist → fingers) ----
      // Gait studies: arms swing like passive pendulums, ~±15–25° at walking pace, more when running.
      // Left arm back when the left leg is forward (left heel strike), slightly lagging.
      const gaitSwing = Math.cos(TAU * (phaseL - 0.04)) * (0.14 + 0.36 * stride) * ground * moving;
      for (const side of ["left", "right"] as const) {
        const dir = side === "left" ? 1 : -1; // left arm is on +X
        const rig = arms[side];
        // Arms swing opposite to the leg on the same side (+X rotation = backwards).
        // Relaxed arms hang with gravity, so when the torso tips forward they swing forward
        // relative to it (they stay roughly vertical), like a ragdoll's would.
        const swingTarget =
          (side === "left" ? gaitSwing : -gaitSwing) - 0.07 -
          // (less while bending over a table, so the free hand stays clear of it)
          torsoPitch * (0.8 - 0.4 * Math.min(1, s.reachLean * 2));
        // Hanging close to the body; the near side of the hand rests by the thigh.
        const spreadTarget = 1.43 - s.air * 0.45 - crouch * 0.25 + breathe * 0.008;

        // Shoulder: a pendulum (slightly under-damped → natural overshoot). Inertia pushes
        // it: arms trail behind when you speed up, swing on when you stop, and fly out
        // sideways in turns.
        // Seated at the desk: forearms forward, hands resting on the keyboard and mouse.
        const swing = clampSpring(rig.swing, -0.95, 0.75, swingTarget + (SEATED.armForward - swingTarget) * seat, 50, 8, dt, body.accForward * 2.6 - dir * body.yawAcc * 0.05);
        const spread = Math.min(1.5, rig.spread.step(spreadTarget + (SEATED.armSpread - spreadTarget) * seat, 70, 12, dt, -dir * body.accSide * 1.3 + body.accUp * 0.6));
        // Elbow: bends more as the arm comes forward, and lags behind fast swings (drag).
        // Arms stay long and beside the body: only a soft bend at rest and when walking,
        // a moderate one when running (never a right angle with the hands out in front).
        const elbowTarget =
          (side === "left" ? 0.14 : 0.2) +
          0.12 * stride + 0.45 * run + Math.max(0, -swing) * 0.25 + Math.max(0, -rig.swing.v) * 0.03 + s.air * 0.3;
        const elbow = rig.elbow.step(elbowTarget + (SEATED.elbow - elbowTarget) * seat, 45, 8, dt);
        // Wrist: flops opposite to the forearm's motion, then settles.
        const wrist = rig.wrist.step(0, 35, 6, dt, rig.elbow.v * 1.1 + rig.swing.v * 0.9 + body.accForward * 0.6);
        const curl = rig.curl.step(1 + 0.9 * run - 0.35 * s.air, 30, 9, dt);

        set(`${side}Shoulder`, 0, side === "right" ? s.shoulder : 0, -dir * (0.04 + breathe * 0.01) + dir * swing * 0.04);
        // (In T-pose, a small Y turn towards -dir brings the arm in front of the body.)
        set(`${side}UpperArm`, swing, -dir * 0.05, -dir * spread, "XZY");
        set(`${side}LowerArm`, dir * SEATED.forearmTwist * seat, -dir * elbow, 0);
        // Wrist: neutral with a touch of ulnar deviation (hand tilts towards the little finger).
        set(`${side}Hand`, wrist * 0.15, dir * 0.12, dir * wrist * 0.3);
        fingers(side, curl);
      }

      // --- Hands resting on things (keyboard and mouse at the desk) -----------
      s.handsOn = damp(s.handsOn, hands ? Math.max(smoothstep(seat, 0.4, 0.9), s.lift, hands.carrying ? 1 : 0) : 0, lift !== null ? 10 : 4, dt);
      if (shoulders && lift !== null) {
        hips?.updateWorldMatrix(true, true);
        for (const side of ["left", "right"] as const) {
          const upperArm = bone(`${side}UpperArm`);
          if (!upperArm) continue;
          upperArm.getWorldPosition(v1);
          shoulders[side][0] = v1.x;
          shoulders[side][1] = v1.y;
          shoulders[side][2] = v1.z;
        }
      }
      if (s.handsOn > 0.001 && hands) {
        hips?.updateWorldMatrix(true, true);
        vrm.scene.getWorldQuaternion(qa);
        const facing = v3.set(0, 0, 1).applyQuaternion(qa).setY(0).normalize().clone();
        for (const side of ["left", "right"] as const) {
          const target = hands[side];
          const hand = bone(`${side}Hand`);
          if (!target || !hand) continue;
          if (lift !== null) {
            // Holding a bar or a dumbbell: the target is where the handle is. Close the fist
            // and turn the hand first, measure where the fist's centre sits relative to the
            // wrist, then put the wrist there so the handle ends up inside the fist.
            T2.set(target[0], target[1], target[2]);
            const aimed = liftGrip?.[side];
            const turned = aimed ? aimedRotation(side, aimed, handWorld) : gripRotation(side, facing, handWorld);
            fist(side);
            if (turned) {
              qHand.copy(hand.quaternion);
              setWorldRotation(hand, handWorld, 1);
              if (fistCentre(side, fistC)) T2.sub(fistC.sub(hand.getWorldPosition(wristW))); // wrist = handle − (fist − wrist)
              hand.quaternion.copy(qHand);
              hand.updateWorldMatrix(false, true);
            }
            solveArm(side, s.handsOn, T2);
            if (turned) setWorldRotation(hand, handWorld, s.handsOn);
            continue;
          }
          // A touch of movement, like typing / nudging the mouse.
          const aim = hands.aims?.[side];
          if (aim) {
            T2.set(target[0], target[1] + breathe * 0.001, target[2]);
            solveArm(side, s.handsOn, T2);
            if (aimedRotation(side, aim, handWorld)) setWorldRotation(hand, handWorld, s.handsOn);
            fingers(side, 1.1);
            // Where the hand goes home to after picking something up.
            if (side === "right") pinchPoint(hand, pinchPose(0.014).centre, homeAt);
            continue;
          }
          const jiggle = side === "left" ? Math.sin(t * 7.3) * 0.004 : Math.sin(t * 1.7) * 0.01;
          T2.set(target[0], target[1], target[2] + jiggle);
          solveArm(side, s.handsOn, T2);
          if (restingHandRotation(side, facing, handWorld)) setWorldRotation(hand, handWorld, s.handsOn);
          fingers(side, 1.15);
        }
      }

      // --- Picking something up: fingertips first, the arm follows -------------
      if (reaching) reachWith(reaching, dt);
    },
  };
}
