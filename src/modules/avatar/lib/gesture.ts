import * as THREE from "three";
import { PINCH, type PinchPose } from "../config/grip";
import type { AvatarReach, HandStep } from "../model/types";

const { clamp, lerp } = THREE.MathUtils;

/** Starts and stops gently, like a real arm (no jump in speed or acceleration). */
export const ease = (p: number, from = 0, to = 1) => {
  const t = clamp((p - from) / (to - from), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

const mix = (a: number[], b: number[], t: number) => a.map((x, i) => lerp(x, b[i], t));

/** The hand's shape for holding something `half` a thickness wide, blended from the table. */
export function pinchPose(half: number): PinchPose {
  const h = clamp(half, PINCH[0].half, PINCH[PINCH.length - 1].half);
  const i = Math.max(1, PINCH.findIndex((p) => p.half >= h));
  const [a, b] = [PINCH[i - 1], PINCH[i]];
  const t = (h - a.half) / (b.half - a.half);
  return {
    half: h,
    thumb: mix(a.thumb, b.thumb, t),
    index: mix(a.index, b.index, t),
    middle: mix(a.middle, b.middle, t),
    centre: mix(a.centre, b.centre, t),
    up: mix(a.up, b.up, t),
    across: mix(a.across, b.across, t),
  };
}

/** Timing (seconds, plus seconds per metre travelled). */
const TIME = {
  reach: [0.62, 0.55],
  close: 0.2,
  carry: [0.72, 0.95],
  open: 0.18,
  /** Straight up, clear of the piece, before going anywhere else. */
  rise: 0.3,
  home: [0.55, 0.35],
} as const;
/** The fingers open this much wider than the thing on the way down to it. */
const ROOM = 0.0035;
/** How far above the thing the hand arrives before it comes straight down. */
const HOVER = 0.045;
/** A relaxed, half-open hand, on the way there and back. */
const RELAXED = 0.014;

type Phase = "reach" | "close" | "carry" | "open" | "rise" | "home" | "over";

/**
 * A pick-up-and-put-down gesture, second by second. It only knows where the fingertips
 * should be and how far apart; lib/pose.ts makes the arm and hand follow.
 */
export class Gesture {
  phase: Phase = "reach";
  /** Where the fingertips should meet (world). */
  readonly point = new THREE.Vector3();
  /** Half the gap between them. */
  half = RELAXED;
  /** How much the arm follows the gesture instead of its resting pose. */
  weight = 0;
  /** Where the hand is heading: the body leans for this, and the eyes follow it. */
  readonly goal = new THREE.Vector3();
  private t = 0;
  private length = 1;
  private index = 0;
  private readonly start = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private top = 0;
  /** How high the hand has to stay to clear what it was working between. */
  private clear = 0;
  private startHalf = RELAXED;
  private startWeight = 0;

  constructor(
    readonly reach: AvatarReach,
    from: THREE.Vector3,
    private readonly home: (out: THREE.Vector3) => THREE.Vector3,
    /** The gesture this one takes over from, if the hand was still busy. */
    before: Gesture | null = null,
  ) {
    this.weight = before?.weight ?? 0;
    this.point.copy(from);
    this.enter("reach");
    reach.begun?.();
  }

  get step(): HandStep | null {
    return this.reach.steps[this.index] ?? null;
  }
  get holding() {
    return this.phase === "carry";
  }
  /** The fingers are around something: which way the hand is turned must not change. */
  get engaged() {
    return this.phase === "close" || this.phase === "carry" || this.phase === "open";
  }

  private travel([base, perMetre]: readonly [number, number]) {
    this.length = base + perMetre * Math.hypot(this.end.x - this.start.x, this.end.z - this.start.z);
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.t = 0;
    this.start.copy(this.point);
    this.startHalf = this.half;
    this.startWeight = this.weight;
    const step = this.step;
    if (phase === "reach" && step) {
      step.from(this.end);
      this.top = Math.max(this.end.y + HOVER, this.start.y + 0.02, step.above);
      this.travel(TIME.reach);
    } else if (phase === "carry" && step) {
      step.to(this.end);
      this.top = Math.max(step.over, Math.max(this.start.y, this.end.y) + 0.025);
      this.travel(TIME.carry);
      step.taken?.();
    } else if (phase === "rise" && step) {
      this.end.copy(this.start);
      this.end.y = this.clear = Math.max(this.start.y + HOVER, step.above);
      this.length = TIME.rise;
      step.placed?.();
    } else if (phase === "home") {
      this.home(this.end);
      this.top = Math.max(this.start.y, this.end.y + 0.05, this.clear);
      this.travel(TIME.home);
    } else {
      this.end.copy(this.start);
      this.length = phase === "close" ? TIME.close : TIME.open;
    }
    this.goal.copy(this.end);
  }

  private next() {
    // Land exactly, however long the last frame was.
    if (this.phase === "reach" || this.phase === "carry") this.point.copy(this.end);
    if (this.phase === "reach") this.enter("close");
    else if (this.phase === "close") this.enter("carry");
    else if (this.phase === "carry") this.enter("open");
    else if (this.phase === "open") this.enter("rise");
    else if (this.phase === "rise") {
      this.index++;
      if (this.step) this.enter("reach");
      else {
        this.reach.done();
        this.enter("home");
      }
    } else this.phase = "over";
  }

  /** Up, across, down: hardly sideways while low, so it clears whatever stands around it. */
  private arc(p: number) {
    const { start, end, top, point } = this;
    const [leave, arrive] = this.phase === "carry" ? [0.24, 0.76] : [0.14, 0.8];
    const across = ease(p, leave, arrive);
    point.x = lerp(start.x, end.x, across);
    point.z = lerp(start.z, end.z, across);
    point.y = p < 0.5 ? lerp(start.y, top, ease(p, 0, 0.4)) : lerp(top, end.y, ease(p, 0.6, 1));
  }

  /** Let go of the whole thing and bring the hand home. */
  release() {
    if (this.phase !== "home" && this.phase !== "over") this.enter("home");
  }

  /** `across` = the direction from thumb to fingers right now (world, horizontal). */
  update(dt: number, across: THREE.Vector3) {
    if (this.phase === "over") return;
    this.t += dt;
    if (this.t >= this.length) {
      const extra = Math.min(this.t - this.length, 0.05);
      this.next();
      this.t = extra;
    }
    const p = clamp(this.t / this.length, 0, 1);
    const step = this.step;
    const half = step?.half(across.x, across.z) ?? RELAXED;
    const open = step ? Math.max(half, step.widest(across.x, across.z)) + ROOM : RELAXED;
    switch (this.phase as Phase) {
      case "reach":
        this.arc(p);
        this.half = lerp(this.startHalf, open, ease(p, 0, 0.5));
        this.weight = lerp(this.startWeight, 1, ease(p, 0, 0.4));
        break;
      case "close":
        this.half = lerp(open, half, ease(p));
        break;
      case "carry":
        this.arc(p);
        this.half = half;
        break;
      case "open":
        this.half = lerp(half, open, ease(p));
        break;
      case "rise":
        this.point.y = lerp(this.start.y, this.end.y, ease(p));
        break;
      case "home":
        this.arc(p);
        this.half = lerp(this.startHalf, RELAXED, ease(p, 0, 0.5));
        this.weight = this.startWeight * (1 - ease(p, 0.45, 1));
        break;
      case "over":
        this.weight = 0;
    }
  }
}
