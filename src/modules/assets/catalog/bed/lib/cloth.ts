/**
 * A small position-based cloth (Verlet integration + distance constraints), made
 * for the duvet: a grid of particles that stretches very little, bunches up softly
 * when squeezed, drapes over boxes and capsules (mattress, pillows, your body), and
 * lies on top of itself when folded (self-collision through a spatial hash).
 */
export type V3 = readonly [number, number, number];

/** A box the cloth can't get into: min and max corners. */
export interface ClothBox {
  min: V3;
  max: V3;
}
/** A capsule (segment a–b with radius r) the cloth drapes over, e.g. a limb. */
export interface ClothCapsule {
  a: V3;
  b: V3;
  r: number;
}

/** Lifts a ready-made shape over the capsules, sloping down around them (no simulation). */
export function layOver(pos: Float32Array, capsules: ClothCapsule[], margin = 0.03) {
  for (let k = 0; k < pos.length; k += 3) {
    for (const { a, b, r } of capsules) {
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
      const t = Math.min(1, Math.max(0, ((pos[k] - a[0]) * dx + (pos[k + 2] - a[2]) * dz) / Math.max(1e-6, dx * dx + dz * dz)));
      const away = Math.hypot(pos[k] - a[0] - dx * t, pos[k + 2] - a[2] - dz * t);
      const top = a[1] + (b[1] - a[1]) * t + r + margin;
      pos[k + 1] = Math.max(pos[k + 1], top - Math.max(0, away - r) * 1.3);
    }
  }
}

const GRAVITY = -9.8;
const DAMPING = 0.985;
/** How thick the fabric is when it lies on something (metres). */
const THICKNESS = 0.02;
/** Layers of the duvet keep this far apart (its loft). */
const SELF = 0.045;
const HASH_SIZE = 4093;

export class Cloth {
  readonly count: number;
  readonly pos: Float32Array;
  private prev: Float32Array;
  private pinned: Uint8Array;
  private pins: Float32Array;
  private cons: Int32Array;
  private rest: Float32Array;
  private stretch: Float32Array;
  private squeeze: Float32Array;
  private cellStart = new Int32Array(HASH_SIZE + 1);
  private cellEntries: Int32Array;
  /** Largest movement in the last step (metres) — lets the owner stop simulating at rest. */
  motion = 0;

  constructor(
    readonly nx: number,
    readonly ny: number,
    spacingX: number,
    spacingY: number,
  ) {
    this.count = nx * ny;
    this.pos = new Float32Array(this.count * 3);
    this.prev = new Float32Array(this.count * 3);
    this.pinned = new Uint8Array(this.count);
    this.pins = new Float32Array(this.count * 3);
    this.cellEntries = new Int32Array(this.count);
    const list: number[] = [];
    const rest: number[] = [];
    const stretch: number[] = [];
    const squeeze: number[] = [];
    const add = (a: number, b: number, length: number, s: number, q: number) => {
      list.push(a, b);
      rest.push(length);
      stretch.push(s);
      squeeze.push(q);
    };
    const id = (i: number, j: number) => j * nx + i;
    const diag = Math.hypot(spacingX, spacingY);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        // Structure: barely stretches, but gives way when pushed together (soft bunching).
        if (i + 1 < nx) add(id(i, j), id(i + 1, j), spacingX, 1, 0.3);
        if (j + 1 < ny) add(id(i, j), id(i, j + 1), spacingY, 1, 0.3);
        // Shear.
        if (i + 1 < nx && j + 1 < ny) {
          add(id(i, j), id(i + 1, j + 1), diag, 0.6, 0.2);
          add(id(i + 1, j), id(i, j + 1), diag, 0.6, 0.2);
        }
        // Bending: weak, so it folds and drapes instead of staying stiff.
        if (i + 2 < nx) add(id(i, j), id(i + 2, j), spacingX * 2, 0.12, 0.06);
        if (j + 2 < ny) add(id(i, j), id(i, j + 2), spacingY * 2, 0.12, 0.06);
      }
    }
    this.cons = Int32Array.from(list);
    this.rest = Float32Array.from(rest);
    this.stretch = Float32Array.from(stretch);
    this.squeeze = Float32Array.from(squeeze);
  }

  /** Place every particle (at rest). */
  setPositions(positions: Float32Array) {
    this.pos.set(positions);
    this.prev.set(positions);
  }

  /** Hold particle `i` at a point (it follows each step), or let go with `null`. */
  pin(i: number, at: V3 | null) {
    this.pinned[i] = at ? 1 : 0;
    if (at) this.pins.set(at, i * 3);
  }

  /** Keep particle `i` from going below `minX` (e.g. the foot end tucked in). */
  holdX(i: number, minX: number) {
    const k = i * 3;
    if (this.pos[k] >= minX) return;
    this.pos[k] = minX;
    this.prev[k] = minX;
  }

  step(dt: number, iterations: number, boxes: ClothBox[], capsules: ClothCapsule[], floor = 0) {
    const { pos, prev, pinned, pins, count } = this;
    const g = GRAVITY * dt * dt;
    let motion = 0;
    // 1. Integrate.
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      if (pinned[i]) {
        prev[k] = pos[k];
        prev[k + 1] = pos[k + 1];
        prev[k + 2] = pos[k + 2];
        pos[k] = pins[k];
        pos[k + 1] = pins[k + 1];
        pos[k + 2] = pins[k + 2];
        continue;
      }
      for (let c = 0; c < 3; c++) {
        const p = pos[k + c];
        const v = (p - prev[k + c]) * DAMPING + (c === 1 ? g : 0);
        prev[k + c] = p;
        pos[k + c] = p + v;
        motion = Math.max(motion, Math.abs(v));
      }
    }
    this.motion = motion;

    // 2. Constraints, collisions.
    const { cons, rest, stretch, squeeze } = this;
    for (let it = 0; it < iterations; it++) {
      for (let c = 0; c < rest.length; c++) {
        const a = cons[c * 2] * 3;
        const b = cons[c * 2 + 1] * 3;
        const dx = pos[b] - pos[a];
        const dy = pos[b + 1] - pos[a + 1];
        const dz = pos[b + 2] - pos[a + 2];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const diff = (len - rest[c]) / len;
        const stiff = diff > 0 ? stretch[c] : squeeze[c];
        const wa = pinned[a / 3] ? 0 : 1;
        const wb = pinned[b / 3] ? 0 : 1;
        const w = wa + wb;
        if (w === 0) continue;
        const f = (diff * stiff) / w;
        pos[a] += dx * f * wa;
        pos[a + 1] += dy * f * wa;
        pos[a + 2] += dz * f * wa;
        pos[b] -= dx * f * wb;
        pos[b + 1] -= dy * f * wb;
        pos[b + 2] -= dz * f * wb;
      }
      this.collide(boxes, capsules, floor);
    }
    this.selfCollide();
    // Solid things win over the layers pushing each other apart.
    this.collide(boxes, capsules, floor);
  }

  /** Push particles out of boxes, capsules and the floor; contact acts as friction. */
  private collide(boxes: ClothBox[], capsules: ClothCapsule[], floor: number) {
    const { pos, prev, pinned, count } = this;
    for (let i = 0; i < count; i++) {
      if (pinned[i]) continue;
      const k = i * 3;
      let hit = false;
      if (pos[k + 1] < floor + THICKNESS) {
        pos[k + 1] = floor + THICKNESS;
        hit = true;
      }
      for (const box of boxes) {
        const x0 = box.min[0] - THICKNESS, x1 = box.max[0] + THICKNESS;
        const y0 = box.min[1] - THICKNESS, y1 = box.max[1] + THICKNESS;
        const z0 = box.min[2] - THICKNESS, z1 = box.max[2] + THICKNESS;
        const x = pos[k], y = pos[k + 1], z = pos[k + 2];
        if (x <= x0 || x >= x1 || y <= y0 || y >= y1 || z <= z0 || z >= z1) continue;
        // Out through the nearest face (the top, nearly always).
        const d = [x - x0, x1 - x, y - y0, y1 - y, z - z0, z1 - z];
        let m = 3;
        for (let f = 0; f < 6; f++) if (d[f] < d[m]) m = f;
        if (m === 0) pos[k] = x0;
        else if (m === 1) pos[k] = x1;
        else if (m === 2) pos[k + 1] = y0;
        else if (m === 3) pos[k + 1] = y1;
        else if (m === 4) pos[k + 2] = z0;
        else pos[k + 2] = z1;
        hit = true;
      }
      for (const cap of capsules) {
        const [ax, ay, az] = cap.a;
        const bx = cap.b[0] - ax, by = cap.b[1] - ay, bz = cap.b[2] - az;
        const px = pos[k] - ax, py = pos[k + 1] - ay, pz = pos[k + 2] - az;
        const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
        const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const r = cap.r + THICKNESS;
        if (dist >= r) continue;
        if (dist < r * 0.6 && dy < 0) {
          // Deep inside and below the middle: it was pushed through — out over the top.
          pos[k + 1] = ay + by * t + Math.sqrt(Math.max(0, r * r - dx * dx - dz * dz));
        } else {
          const s = r / Math.max(dist, 1e-6);
          pos[k] = ax + bx * t + dx * s;
          pos[k + 1] = ay + by * t + dy * s;
          pos[k + 2] = az + bz * t + dz * s;
        }
        hit = true;
      }
      if (hit) {
        // Friction: lose most of the sliding speed while touching something (cotton grips).
        prev[k] += (pos[k] - prev[k]) * 0.85;
        prev[k + 1] += (pos[k + 1] - prev[k + 1]) * 0.85;
        prev[k + 2] += (pos[k + 2] - prev[k + 2]) * 0.85;
      }
    }
  }

  /** Keep layers apart (folded part lying on the rest) — spatial hash of the particles. */
  private selfCollide() {
    const { pos, pinned, count, nx, cellStart, cellEntries } = this;
    const cell = SELF;
    const hash = (x: number, y: number, z: number) => Math.abs((x * 92837111) ^ (y * 689287499) ^ (z * 283923481)) % HASH_SIZE;
    cellStart.fill(0);
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      cellStart[hash(Math.floor(pos[k] / cell), Math.floor(pos[k + 1] / cell), Math.floor(pos[k + 2] / cell))]++;
    }
    let start = 0;
    for (let h = 0; h < HASH_SIZE; h++) {
      start += cellStart[h];
      cellStart[h] = start;
    }
    cellStart[HASH_SIZE] = start;
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      const h = hash(Math.floor(pos[k] / cell), Math.floor(pos[k + 1] / cell), Math.floor(pos[k + 2] / cell));
      cellEntries[--cellStart[h]] = i;
    }
    const min2 = SELF * SELF;
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      const ix = i % nx, iy = (i / nx) | 0;
      const cx = Math.floor(pos[k] / cell), cy = Math.floor(pos[k + 1] / cell), cz = Math.floor(pos[k + 2] / cell);
      for (let ox = -1; ox <= 1; ox++)
        for (let oy = -1; oy <= 1; oy++)
          for (let oz = -1; oz <= 1; oz++) {
            const h = hash(cx + ox, cy + oy, cz + oz);
            for (let e = cellStart[h]; e < cellStart[h + 1]; e++) {
              const j = cellEntries[e];
              if (j <= i) continue;
              // Neighbours in the grid are held apart by the fabric itself.
              const jx = j % nx, jy = (j / nx) | 0;
              if (Math.abs(jx - ix) <= 2 && Math.abs(jy - iy) <= 2) continue;
              const m = j * 3;
              const dx = pos[m] - pos[k], dy = pos[m + 1] - pos[k + 1], dz = pos[m + 2] - pos[k + 2];
              const d2 = dx * dx + dy * dy + dz * dz;
              if (d2 >= min2 || d2 < 1e-12) continue;
              const d = Math.sqrt(d2);
              const wi = pinned[i] ? 0 : 1, wj = pinned[j] ? 0 : 1;
              if (wi + wj === 0) continue;
              const f = (SELF - d) / d / (wi + wj);
              pos[k] -= dx * f * wi;
              pos[k + 1] -= dy * f * wi;
              pos[k + 2] -= dz * f * wi;
              pos[m] += dx * f * wj;
              pos[m + 1] += dy * f * wj;
              pos[m + 2] += dz * f * wj;
            }
          }
    }
  }
}
