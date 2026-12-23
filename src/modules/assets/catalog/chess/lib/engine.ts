import type { Kind, Position } from "./rules";
import type { Checks, VariantId } from "./variants";

/**
 * The opponent's chess brain: iterative-deepening alpha-beta with a transposition table,
 * null-move pruning, killer and history move ordering, check extensions and a capture
 * search at the leaves (so it never stops thinking in the middle of an exchange).
 *
 * It has its own compact board (0x88: index = rank × 16 + file, so off-board squares have
 * a bit in 0x88 set) because rules.ts copies the board for every move, which is clear but
 * far too slow here. The tests check both generate exactly the same moves.
 */
const [P, N, B, R, Q, K] = [1, 2, 3, 4, 5, 6];
const CODE: Record<Kind, number> = { p: P, n: N, b: B, r: R, q: Q, k: K };
const KINDS = ["", "p", "n", "b", "r", "q", "k"] as const;
const KNIGHT = [33, 31, 18, 14, -33, -31, -18, -14];
const DIAGONAL = [17, 15, -17, -15];
const STRAIGHT = [16, 1, -16, -1];
const ALL = [...DIAGONAL, ...STRAIGHT];

const VALUE = [0, 100, 320, 330, 500, 900, 0];
const PHASE = [0, 0, 1, 1, 2, 4, 0]; // 24 with every piece on the board
const MATE = 30_000;
const INFINITE = 32_000;

/** Where each piece likes to stand (white's view, a8 first), in hundredths of a pawn. */
// prettier-ignore
const TABLES: Record<string, number[]> = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
  // Once the queens are off, the king belongs in the middle.
  e: [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50],
};
/** Value + table by [piece code + 6][square], white positive. */
const MID = Array.from({ length: 13 }, () => new Int16Array(128));
const END = Array.from({ length: 13 }, () => new Int16Array(128));
for (let kind = P; kind <= K; kind++) {
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) continue;
    const [file, rank] = [sq & 7, sq >> 4];
    const mid = TABLES[KINDS[kind]];
    const end = kind === K ? TABLES.e : mid;
    MID[6 + kind][sq] = VALUE[kind] + mid[(7 - rank) * 8 + file];
    END[6 + kind][sq] = VALUE[kind] + end[(7 - rank) * 8 + file];
    MID[6 - kind][sq] = -(VALUE[kind] + mid[rank * 8 + file]);
    END[6 - kind][sq] = -(VALUE[kind] + end[rank * 8 + file]);
  }
}

// Random numbers that identify a position (fixed seed, so runs are repeatable).
let seed = 0x9e3779b9;
const random32 = () => {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed | 0;
};
const table = (n: number) => Int32Array.from({ length: n }, random32);
const [HASH_A, HASH_B] = [table(13 * 128), table(13 * 128)];
const [CASTLE_A, CASTLE_B] = [table(16), table(16)];
const [EP_A, EP_B] = [table(128), table(128)];
const [CHECK_A, CHECK_B] = [table(8), table(8)];
const [SIDE_A, SIDE_B] = [random32(), random32()];

const TT_SIZE = 1 << 18;
const ttKey = new Int32Array(TT_SIZE);
const ttMove = new Int32Array(TT_SIZE);
const ttScore = new Int16Array(TT_SIZE);
const ttDepth = new Int8Array(TT_SIZE);
const ttFlag = new Uint8Array(TT_SIZE); // 1 exact, 2 at least, 3 at most

// A move in one number: from, to, promotion, and what kind of move it is.
const EN_PASSANT = 1 << 17;
const CASTLE = 1 << 18;
const DOUBLE = 1 << 19;
const fromOf = (m: number) => m & 127;
const toOf = (m: number) => (m >> 7) & 127;
const promoOf = (m: number) => (m >> 14) & 7;

const to88 = (sq: number) => ((sq >> 3) << 4) | (sq & 7);
const to64 = (sq: number) => ((sq >> 4) << 3) | (sq & 7);
/** Castling rights that survive a move from or to this square. */
const RIGHTS = new Uint8Array(128).fill(15);
RIGHTS[0x04] = 12;
RIGHTS[0x74] = 3;
RIGHTS[0x07] = 14;
RIGHTS[0x00] = 13;
RIGHTS[0x77] = 11;
RIGHTS[0x70] = 7;
const HILL88 = new Set([0x33, 0x34, 0x43, 0x44]);

class Board {
  sq = new Int8Array(128);
  /** 1 = white to move, -1 = black. */
  side = 1;
  castle = 0;
  ep = -1;
  half = 0;
  a = 0;
  b = 0;
  mid = 0;
  end = 0;
  phase = 0;
  king = [0, 0]; // white, black
  /** Checks given (three-check). */
  checks = [0, 0];
  private stack: number[] = [];

  constructor(pos: Position, checks: Checks) {
    pos.board.forEach((p, i) => {
      if (p) this.put(to88(i), p.color === "w" ? CODE[p.kind] : -CODE[p.kind]);
    });
    this.side = pos.turn === "w" ? 1 : -1;
    const c = pos.castling;
    this.castle = (c.K ? 1 : 0) | (c.Q ? 2 : 0) | (c.k ? 4 : 0) | (c.q ? 8 : 0);
    this.ep = pos.ep === null ? -1 : to88(pos.ep);
    this.half = pos.halfmove;
    this.checks = [checks.w, checks.b];
    this.a ^= CASTLE_A[this.castle] ^ (this.ep >= 0 ? EP_A[this.ep] : 0) ^ (this.side < 0 ? SIDE_A : 0);
    this.b ^= CASTLE_B[this.castle] ^ (this.ep >= 0 ? EP_B[this.ep] : 0) ^ (this.side < 0 ? SIDE_B : 0);
  }

  private put(sq: number, piece: number) {
    this.sq[sq] = piece;
    const i = (piece + 6) * 128 + sq;
    this.a ^= HASH_A[i];
    this.b ^= HASH_B[i];
    this.mid += MID[piece + 6][sq];
    this.end += END[piece + 6][sq];
    this.phase += PHASE[Math.abs(piece)];
    if (piece === K) this.king[0] = sq;
    else if (piece === -K) this.king[1] = sq;
  }

  private take(sq: number) {
    const piece = this.sq[sq];
    this.sq[sq] = 0;
    const i = (piece + 6) * 128 + sq;
    this.a ^= HASH_A[i];
    this.b ^= HASH_B[i];
    this.mid -= MID[piece + 6][sq];
    this.end -= END[piece + 6][sq];
    this.phase -= PHASE[Math.abs(piece)];
  }

  attacked(sq: number, by: number) {
    const s = this.sq;
    // A pawn attacks forwards, so look one step back from the square.
    for (const d of by > 0 ? [-15, -17] : [15, 17]) if (!((sq + d) & 0x88) && s[sq + d] === by * P) return true;
    for (const d of KNIGHT) if (!((sq + d) & 0x88) && s[sq + d] === by * N) return true;
    for (const d of ALL) if (!((sq + d) & 0x88) && s[sq + d] === by * K) return true;
    for (let i = 0; i < 8; i++) {
      const d = ALL[i];
      for (let t = sq + d; !(t & 0x88); t += d) {
        const p = s[t] * by;
        if (p === 0) continue;
        if (p === Q || p === (i < 4 ? B : R)) return true;
        break;
      }
    }
    return false;
  }

  inCheck(side = this.side) {
    const king = this.king[side > 0 ? 0 : 1];
    return this.sq[king] === side * K && this.attacked(king, -side);
  }

  /** Every move the pieces can make, before checking the king's safety. */
  moves(capturesOnly: boolean, out: number[]) {
    const { sq: s, side } = this;
    for (let from = 0; from < 128; from++) {
      if (from & 0x88) continue;
      const piece = s[from] * side;
      if (piece <= 0) continue;
      if (piece === P) {
        const up = side * 16;
        const last = side > 0 ? 7 : 0;
        const add = (to: number, flag = 0) => {
          const m = from | (to << 7) | flag;
          if (to >> 4 === last) for (const promo of [Q, N, R, B]) out.push(m | (promo << 14));
          else out.push(m);
        };
        const one = from + up;
        if (!(one & 0x88) && !s[one]) {
          if (!capturesOnly || one >> 4 === last) add(one);
          if (!capturesOnly && from >> 4 === (side > 0 ? 1 : 6) && !s[one + up]) add(one + up, DOUBLE);
        }
        for (const to of [one + 1, one - 1]) {
          if (to & 0x88) continue;
          if (s[to] * side < 0) add(to);
          else if (to === this.ep) add(to, EN_PASSANT);
        }
      } else if (piece === N || piece === K) {
        for (const d of piece === N ? KNIGHT : ALL) {
          const to = from + d;
          if (to & 0x88) continue;
          const target = s[to] * side;
          if (target < 0 || (target === 0 && !capturesOnly)) out.push(from | (to << 7));
        }
        if (piece === K && !capturesOnly) this.castling(from, out);
      } else {
        for (const d of piece === B ? DIAGONAL : piece === R ? STRAIGHT : ALL) {
          for (let to = from + d; !(to & 0x88); to += d) {
            const target = s[to] * side;
            if (target > 0) break;
            if (target < 0 || !capturesOnly) out.push(from | (to << 7));
            if (target) break;
          }
        }
      }
    }
    return out;
  }

  private castling(from: number, out: number[]) {
    const { sq: s, side } = this;
    const rights = side > 0 ? this.castle & 3 : this.castle >> 2;
    if (!rights || from !== (side > 0 ? 0x04 : 0x74) || this.attacked(from, -side)) return;
    if (rights & 1 && !s[from + 1] && !s[from + 2] && s[from + 3] === side * R && !this.attacked(from + 1, -side)) out.push(from | ((from + 2) << 7) | CASTLE);
    if (rights & 2 && !s[from - 1] && !s[from - 2] && !s[from - 3] && s[from - 4] === side * R && !this.attacked(from - 1, -side)) out.push(from | ((from - 2) << 7) | CASTLE);
  }

  /** Plays a move; returns false (and takes it back) if it leaves the own king in check. */
  make(m: number) {
    const [from, to, promo, side] = [fromOf(m), toOf(m), promoOf(m), this.side];
    const piece = this.sq[from];
    const victimAt = m & EN_PASSANT ? to - side * 16 : to;
    const victim = this.sq[victimAt];
    this.stack.push(m, victim, this.castle, this.ep, this.half, this.a, this.b);
    if (victim) this.take(victimAt);
    this.take(from);
    this.put(to, promo ? side * promo : piece);
    if (m & CASTLE) {
      const king = to > from;
      this.take(king ? to + 1 : to - 2);
      this.put(king ? to - 1 : to + 1, side * R);
    }
    const castle = this.castle & RIGHTS[from] & RIGHTS[to];
    this.a ^= CASTLE_A[this.castle] ^ CASTLE_A[castle] ^ (this.ep >= 0 ? EP_A[this.ep] : 0) ^ SIDE_A;
    this.b ^= CASTLE_B[this.castle] ^ CASTLE_B[castle] ^ (this.ep >= 0 ? EP_B[this.ep] : 0) ^ SIDE_B;
    this.castle = castle;
    this.ep = m & DOUBLE ? (from + to) >> 1 : -1;
    if (this.ep >= 0) {
      this.a ^= EP_A[this.ep];
      this.b ^= EP_B[this.ep];
    }
    this.half = piece === side * P || victim ? 0 : this.half + 1;
    this.side = -side;
    if (this.inCheck(side)) {
      this.unmake();
      return false;
    }
    return true;
  }

  unmake() {
    const st = this.stack;
    const b = st.pop()!;
    const a = st.pop()!;
    this.half = st.pop()!;
    this.ep = st.pop()!;
    this.castle = st.pop()!;
    const victim = st.pop()!;
    const m = st.pop()!;
    const side = (this.side = -this.side);
    const [from, to] = [fromOf(m), toOf(m)];
    const piece = promoOf(m) ? side * P : this.sq[to];
    this.take(to);
    this.put(from, piece);
    if (m & CASTLE) {
      const king = to > from;
      this.take(king ? to - 1 : to + 1);
      this.put(king ? to + 1 : to - 2, side * R);
    }
    if (victim) this.put(m & EN_PASSANT ? to - side * 16 : to, victim);
    this.a = a;
    this.b = b;
  }

  pass() {
    this.stack.push(this.ep, this.a, this.b);
    this.a ^= SIDE_A ^ (this.ep >= 0 ? EP_A[this.ep] : 0);
    this.b ^= SIDE_B ^ (this.ep >= 0 ? EP_B[this.ep] : 0);
    this.ep = -1;
    this.side = -this.side;
  }

  unpass() {
    this.b = this.stack.pop()!;
    this.a = this.stack.pop()!;
    this.ep = this.stack.pop()!;
    this.side = -this.side;
  }
}

const pawnsW = new Int8Array(10);
const pawnsB = new Int8Array(10);

/** How good the position is for the side to move, in hundredths of a pawn. */
function evaluate(board: Board, variant: VariantId) {
  const s = board.sq;
  const phase = Math.min(24, board.phase);
  let score = (board.mid * phase + board.end * (24 - phase)) / 24;
  // Pawn structure, the bishop pair, rooks on open files, and how freely pieces move.
  pawnsW.fill(0);
  pawnsB.fill(0);
  for (let sq = 16; sq < 112; sq++) {
    if (sq & 0x88) continue;
    if (s[sq] === P) pawnsW[(sq & 7) + 1]++;
    else if (s[sq] === -P) pawnsB[(sq & 7) + 1]++;
  }
  let bishops = 0;
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) continue;
    const p = s[sq];
    if (!p) continue;
    const side = p > 0 ? 1 : -1;
    const kind = p * side;
    const file = (sq & 7) + 1;
    const own = side > 0 ? pawnsW : pawnsB;
    const foe = side > 0 ? pawnsB : pawnsW;
    if (kind === P) {
      if (own[file] > 1) score -= side * 8;
      if (!own[file - 1] && !own[file + 1]) score -= side * 12;
      if (!foe[file - 1] && !foe[file] && !foe[file + 1]) {
        const steps = side > 0 ? sq >> 4 : 7 - (sq >> 4);
        score += side * steps * steps * (phase > 12 ? 1.5 : 3);
      }
    } else if (kind === B || kind === N) {
      if (kind === B) bishops += side > 0 ? 1 : 16;
      let free = 0;
      for (const d of kind === B ? DIAGONAL : KNIGHT) {
        for (let t = sq + d; !(t & 0x88); t += d) {
          if (s[t] * side > 0) break;
          free++;
          if (kind === N || s[t]) break;
        }
      }
      score += side * (free - 5) * 3;
    } else if (kind === R) {
      if (!own[file]) score += side * (foe[file] ? 8 : 18);
    } else if (kind === K && phase > 10) {
      // Pawns in front of the king.
      for (const d of [15, 16, 17]) {
        const t = sq + side * d;
        if (!(t & 0x88) && s[t] === side * P) score += side * 9;
      }
    }
  }
  if ((bishops & 15) > 1) score += 30;
  if (bishops >> 4 > 1) score -= 30;
  if (variant === "threeCheck") score += (board.checks[0] ** 2 - board.checks[1] ** 2) * 90;
  if (variant === "hill") {
    const steps = (k: number) => Math.max(0, Math.abs((k & 7) - 3.5) - 0.5, Math.abs((k >> 4) - 3.5) - 0.5);
    score += (steps(board.king[1]) - steps(board.king[0])) * 22;
  }
  return Math.round(score) * board.side + 10;
}

export interface SearchOptions {
  /** Thinking time in milliseconds. */
  time: number;
  /** Most moves ahead (half-moves). */
  depth: number;
  /** Picks at random between moves this close to the best (hundredths of a pawn). */
  margin?: number;
  variant?: VariantId;
  checks?: Checks;
  /** Moves he likes to play ("e2e3"), as long as they cost no more than `fondness`. */
  favourites?: string[];
  fondness?: number;
  /** Moves that would repeat a position for the third time ("e2e3"): worth a draw. */
  drawn?: string[];
}
export interface SearchResult {
  from: number;
  to: number;
  promotion?: Exclude<Kind, "p" | "k">;
  /** Hundredths of a pawn, for the side to move. */
  score: number;
  depth: number;
  nodes: number;
}

const name = (sq: number) => `${"abcdefgh"[sq & 7]}${(sq >> 4) + 1}`;
class OutOfTime extends Error {}

/** Finds a move. Always answers with a legal one if there is one, however short the time. */
export function search(pos: Position, options: SearchOptions): SearchResult | null {
  const { time, depth: maxDepth, margin = 0, variant = "standard", checks = { w: 0, b: 0 }, favourites = [], fondness = 40, drawn = [] } = options;
  const board = new Board(pos, checks);
  const deadline = performance.now() + time;
  const killers = new Int32Array(256);
  const history = new Int32Array(128 * 128);
  const line: number[] = []; // positions on the way here (repetitions)
  let nodes = 0;
  ttKey.fill(0);

  const order = (moves: number[], first: number, ply: number) => {
    const scores = moves.map((m) => {
      if (m === first) return 1e9;
      const victim = m & EN_PASSANT ? P : Math.abs(board.sq[toOf(m)]);
      if (victim) return 1e8 + victim * 100 - Math.abs(board.sq[fromOf(m)]);
      if (promoOf(m)) return 9e7 + promoOf(m);
      if (m === killers[ply * 2] || m === killers[ply * 2 + 1]) return 8e7;
      return history[fromOf(m) * 128 + toOf(m)];
    });
    return moves.map((m, i) => [m, scores[i]] as const).sort((x, y) => y[1] - x[1]);
  };
  const tick = () => {
    if ((++nodes & 1023) === 0 && performance.now() > deadline) throw new OutOfTime();
  };

  /** Follows captures (and promotions) until the position is quiet. */
  const quiet = (alpha: number, beta: number, ply: number): number => {
    tick();
    if (variant === "hill" && HILL88.has(board.king[board.side > 0 ? 1 : 0])) return ply - MATE;
    const stand = evaluate(board, variant);
    if (stand >= beta || ply > 60) return stand;
    alpha = Math.max(alpha, stand);
    let best = stand;
    for (const [m] of order(board.moves(true, []), 0, 0)) {
      if (stand + VALUE[Math.abs(board.sq[toOf(m)]) || P] + 200 < alpha && !promoOf(m)) continue;
      if (!board.make(m)) continue;
      let score: number;
      try {
        score = -quiet(-beta, -alpha, ply + 1);
      } finally {
        board.unmake(); // also when time runs out in there
      }
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return best;
  };

  /** Plays `m`, looks further, takes it back. Null if it isn't legal. */
  const tryMove = (m: number, look: () => number): number | null => {
    if (!board.make(m)) return null;
    let score: number;
    const us = board.side > 0 ? 1 : 0;
    const counted = variant === "threeCheck" && board.inCheck();
    const [a, b] = [board.a, board.b];
    if (counted) {
      const n = ++board.checks[us];
      board.a ^= CHECK_A[us * 4 + (n & 3)];
      board.b ^= CHECK_B[us * 4 + (n & 3)];
    }
    line.push(board.a);
    try {
      score = look();
    } finally {
      line.pop();
      if (counted) {
        board.checks[us]--;
        board.a = a;
        board.b = b;
      }
      board.unmake();
    }
    return score;
  };

  const negamax = (depth: number, alpha: number, beta: number, ply: number, mayPass: boolean): number => {
    tick();
    if (variant === "hill" && HILL88.has(board.king[board.side > 0 ? 1 : 0])) return ply - MATE;
    if (variant === "threeCheck" && board.checks[board.side > 0 ? 1 : 0] >= 3) return ply - MATE;
    if (board.half >= 100) return 0;
    for (let i = line.length - 3; i >= 0 && i >= line.length - 1 - board.half; i -= 2) if (line[i] === board.a) return 0;
    const check = board.inCheck();
    if (check) depth++;
    if (depth <= 0) return quiet(alpha, beta, ply);
    if (ply > 60) return evaluate(board, variant);

    const slot = board.a & (TT_SIZE - 1);
    let first = 0;
    if (ttKey[slot] === board.b) {
      first = ttMove[slot];
      if (ttDepth[slot] >= depth) {
        const raw = ttScore[slot];
        const score = raw > MATE - 200 ? raw - ply : raw < 200 - MATE ? raw + ply : raw;
        const flag = ttFlag[slot];
        if (flag === 1 || (flag === 2 && score >= beta) || (flag === 3 && score <= alpha)) return score;
      }
    }
    // If giving the other side a free move still wins, this is good enough.
    if (mayPass && !check && depth >= 3 && board.phase > 4 && beta < MATE - 200 && evaluate(board, variant) >= beta) {
      board.pass();
      let score: number;
      try {
        score = -negamax(depth - 3, -beta, 1 - beta, ply + 1, false);
      } finally {
        board.unpass();
      }
      if (score >= beta) return beta;
    }

    const start = alpha;
    let best = -INFINITE;
    let bestMove = 0;
    let played = 0;
    for (const [m, rank] of order(board.moves(false, []), first, ply)) {
      const isQuiet = rank < 8e7;
      const score = tryMove(m, () => {
        const nth = played++;
        if (nth === 0) return -negamax(depth - 1, -beta, -alpha, ply + 1, true);
        // Later moves are probably worse: look less deep first, and again if they aren't.
        const less = depth >= 3 && nth > 3 && isQuiet && !check ? 1 + (nth > 12 ? 1 : 0) : 0;
        let value = -negamax(depth - 1 - less, -alpha - 1, -alpha, ply + 1, true);
        if (value > alpha && less) value = -negamax(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (value > alpha && value < beta) value = -negamax(depth - 1, -beta, -alpha, ply + 1, true);
        return value;
      });
      if (score === null) continue;
      if (score > best) {
        best = score;
        bestMove = m;
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (isQuiet) {
          killers[ply * 2 + 1] = killers[ply * 2];
          killers[ply * 2] = m;
          history[fromOf(m) * 128 + toOf(m)] += depth * depth;
        }
        break;
      }
    }
    if (!played) return check ? ply - MATE : 0;
    ttKey[slot] = board.b;
    ttMove[slot] = bestMove;
    ttDepth[slot] = depth;
    ttScore[slot] = best > MATE - 200 ? best + ply : best < 200 - MATE ? best - ply : best;
    ttFlag[slot] = best >= beta ? 2 : best > start ? 1 : 3;
    return best;
  };

  // --- The moves on the board now --------------------------------------------------
  const legal = order(board.moves(false, []), 0, 0).map(([m]) => m).filter((m) => tryMove(m, () => 0) !== null);
  if (!legal.length) return null;
  const label = (m: number) => name(fromOf(m)) + name(toOf(m));
  const bonus = (m: number) => (favourites.includes(label(m)) ? fondness : 0);
  const slack = Math.max(margin, favourites.length ? fondness : 0);
  line.push(board.a);

  let ranked = legal.map((move) => ({ move, score: 0 }));
  let reached = 0;
  for (let depth = 1; depth <= maxDepth; depth++) {
    const round: typeof ranked = [];
    let best = -INFINITE;
    try {
      for (const { move } of ranked) {
        const floor = Math.max(-INFINITE, best - slack - 1);
        const score = tryMove(move, () => (drawn.includes(label(move)) ? 0 : -negamax(depth - 1, -INFINITE, -floor, 1, true)))!;
        round.push({ move, score });
        best = Math.max(best, score);
      }
    } catch (error) {
      if (!(error instanceof OutOfTime)) throw error;
      // Ran out half-way: the best so far still counts if it includes last round's favourite.
      if (reached && round.length > 1) {
        const done = new Set(round.map((r) => r.move));
        const top = Math.max(...round.map((r) => r.score));
        ranked = [...round.sort((x, y) => y.score - x.score), ...ranked.filter((r) => !done.has(r.move)).map((r) => ({ ...r, score: Math.min(r.score, top - slack - 1) }))];
      }
      break;
    }
    ranked = round.sort((x, y) => y.score - x.score);
    reached = depth;
    if (Math.abs(ranked[0].score) > MATE - 200 || performance.now() > deadline) break;
    if (legal.length === 1) break;
  }

  // The best one, or (for a gentler game, or a move he is fond of) one nearly as good.
  const top = ranked[0].score;
  let choice = ranked[0];
  if (Math.abs(top) < MATE - 200) {
    const liked = ranked.map((r) => ({ ...r, value: r.score + bonus(r.move) })).sort((x, y) => y.value - x.value);
    const close = liked.filter((r) => r.value >= liked[0].value - margin && r.score > 200 - MATE);
    choice = margin ? (close[Math.floor(Math.random() * close.length)] ?? choice) : liked[0];
  }
  const { move: m, score } = choice;
  return {
    from: to64(fromOf(m)),
    to: to64(toOf(m)),
    ...(promoOf(m) ? { promotion: KINDS[promoOf(m)] as SearchResult["promotion"] } : {}),
    score,
    depth: reached,
    nodes,
  };
}

/** Counts every line of play `depth` moves deep (for checking the move generator). */
export function perft(pos: Position, depth: number) {
  const board = new Board(pos, { w: 0, b: 0 });
  const count = (d: number): number => {
    if (d === 0) return 1;
    let n = 0;
    for (const m of board.moves(false, [])) {
      if (!board.make(m)) continue;
      n += count(d - 1);
      board.unmake();
    }
    return n;
  };
  return count(depth);
}

