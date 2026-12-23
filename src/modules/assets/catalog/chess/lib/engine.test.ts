import { describe, expect, it, vi } from "vitest";
import { perft, search } from "./engine";
import { fromFen, squareName } from "./notation";
import { initialPosition, legalMoves, makeMove, type Position } from "./rules";

const best = (fen: string, options = {}) => {
  const m = search(fromFen(fen), { time: 1500, depth: 8, ...options })!;
  return squareName(m.from) + squareName(m.to);
};
const slowPerft = (pos: Position, depth: number): number => (depth ? legalMoves(pos).reduce((n, m) => n + slowPerft(makeMove(pos, m), depth - 1), 0) : 1);

describe("the opponent's engine", () => {
  it("generates the standard number of moves", () => {
    expect(perft(initialPosition(), 4)).toBe(197_281);
    // "Kiwipete": castling, en passant, promotion and pins all at once.
    const tricky = fromFen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
    expect(perft(tricky, 3)).toBe(97_862);
    expect(slowPerft(tricky, 2)).toBe(perft(tricky, 2));
    expect(perft(fromFen("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1"), 3)).toBe(9_467);
  });

  it("finds mate in one and in two", () => {
    expect(best("6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1")).toBe("d1d8");
    const ladder = search(fromFen("7k/8/8/8/8/8/R7/1R4K1 w - - 0 1"), { time: 3000, depth: 6 })!;
    expect(ladder.score).toBe(30_000 - 3); // mate on the third half-move
  });

  it("takes what is hanging and keeps its own", () => {
    expect(best("4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1", { depth: 3 })).toBe("c3d5");
  });

  it("always answers with a legal move, even with no time at all", () => {
    let position = initialPosition();
    for (let i = 0; i < 60; i++) {
      const legal = legalMoves(position);
      if (!legal.length) break;
      const m = search(position, { time: i % 2 ? 0 : 5, depth: i % 3 ? 40 : 2, margin: i % 4 ? 0 : 90 })!;
      const move = legal.find((l) => l.from === m.from && l.to === m.to && l.promotion === m.promotion);
      expect(move).toBeDefined();
      position = makeMove(position, move!);
    }
    expect(search(fromFen("k7/2Q5/1K6/8/8/8/8/8 b - - 0 1"), { time: 5, depth: 2 })).toBeNull();
  });

  it("respects its time limit", () => {
    const start = performance.now();
    search(fromFen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1"), { time: 200, depth: 40 });
    expect(performance.now() - start).toBeLessThan(400);
  });

  it("puts the board back wherever its time runs out", () => {
    const positions = ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1"].map(fromFen);
    const clock = vi.spyOn(performance, "now");
    try {
      for (const position of positions)
        for (let looks = 1; looks <= 40; looks++) {
          // The clock stands still until the engine has looked at it this often, then time is up.
          let left = looks;
          clock.mockImplementation(() => (left-- > 0 ? 0 : 1e9));
          const m = search(position, { time: 1000, depth: 40 })!;
          expect(legalMoves(position).some((l) => l.from === m.from && l.to === m.to && l.promotion === m.promotion)).toBe(true);
        }
    } finally {
      clock.mockRestore();
    }
  }, 30_000);

  it("plays for the hill and for the third check", () => {
    expect(["e3d4", "e3e4"]).toContain(best("7k/8/8/8/8/4K3/8/r7 w - - 0 1", { variant: "hill" }));
    const m = best("4k3/8/8/8/8/8/3Q4/4K3 w - - 0 1", { variant: "threeCheck", checks: { w: 2, b: 0 } });
    expect(["d2e2", "d2e3", "d2h6", "d2a5", "d2b4", "d2d7", "d2d8", "d2g5"]).toContain(m);
  });

  it("plays a move it is fond of if it costs little, but not a blunder", () => {
    expect(best("rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 1", { depth: 3, favourites: ["c1f4"] })).toBe("c1f4");
    expect(best("rnbqkbnr/pppp1ppp/8/4p1b1/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 1", { depth: 3, favourites: ["c1f4"] })).not.toBe("c1f4");
  });
});
