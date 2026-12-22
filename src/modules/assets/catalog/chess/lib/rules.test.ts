import { describe, expect, it } from "vitest";
import {
  gameState,
  inCheck,
  initialPosition,
  legalMoves,
  makeMove,
  positionKey,
  type Color,
  type Kind,
  type Position,
} from "./rules";

/** Builds a position from FEN so tests can start from well-known positions. */
function fromFen(fen: string): Position {
  const [placement, turn, castling, ep, halfmove = "0", fullmove = "1"] = fen.split(" ");
  const board: Position["board"] = Array(64).fill(null);
  placement.split("/").forEach((row, i) => {
    const rank = 7 - i;
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) file += Number(ch);
      else {
        const color: Color = ch === ch.toUpperCase() ? "w" : "b";
        board[rank * 8 + file] = { color, kind: ch.toLowerCase() as Kind };
        file++;
      }
    }
  });
  const square = (s: string) => (s.charCodeAt(1) - 49) * 8 + (s.charCodeAt(0) - 97);
  return {
    board,
    turn: turn as Color,
    castling: { K: castling.includes("K"), Q: castling.includes("Q"), k: castling.includes("k"), q: castling.includes("q") },
    ep: ep === "-" ? null : square(ep),
    halfmove: Number(halfmove),
    fullmove: Number(fullmove),
  };
}

/** Counts leaf positions at a given depth — the standard move-generator correctness test. */
function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1;
  return legalMoves(pos).reduce((sum, m) => sum + perft(makeMove(pos, m), depth - 1), 0);
}

const sq = (s: string) => (s.charCodeAt(1) - 49) * 8 + (s.charCodeAt(0) - 97);
const play = (pos: Position, from: string, to: string) => {
  const move = legalMoves(pos).find((m) => m.from === sq(from) && m.to === sq(to));
  if (!move) throw new Error(`illegal move ${from}-${to}`);
  return makeMove(pos, move);
};

describe("chess rules", () => {
  it("generates the right number of positions from the start (perft 1–3)", () => {
    const start = initialPosition();
    expect(perft(start, 1)).toBe(20);
    expect(perft(start, 2)).toBe(400);
    expect(perft(start, 3)).toBe(8_902);
  });

  it("handles castling, en passant and promotion (Kiwipete perft 1–2)", () => {
    const kiwipete = fromFen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
    expect(perft(kiwipete, 1)).toBe(48);
    expect(perft(kiwipete, 2)).toBe(2_039);
  });

  it("detects checkmate (fool's mate)", () => {
    let pos = initialPosition();
    pos = play(pos, "f2", "f3");
    pos = play(pos, "e7", "e5");
    pos = play(pos, "g2", "g4");
    pos = play(pos, "d8", "h4");
    expect(inCheck(pos)).toBe(true);
    expect(gameState(pos, [positionKey(pos)])).toEqual({ status: "checkmate", winner: "b" });
  });

  it("detects stalemate", () => {
    const pos = fromFen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    expect(gameState(pos, [positionKey(pos)])).toEqual({ status: "stalemate" });
  });

  it("calls a draw on insufficient material and the fifty-move rule", () => {
    const bare = fromFen("8/8/4k3/8/8/3NK3/8/8 w - - 0 1");
    expect(gameState(bare, [positionKey(bare)])).toEqual({ status: "draw", reason: "insufficient material" });
    const fifty = fromFen("8/8/4k3/8/8/3RK3/8/8 w - - 100 80");
    expect(gameState(fifty, [positionKey(fifty)])).toEqual({ status: "draw", reason: "fifty-move rule" });
  });

  it("calls a draw on threefold repetition", () => {
    let pos = initialPosition();
    const history = [positionKey(pos)];
    for (let i = 0; i < 2; i++) {
      for (const [from, to] of [["g1", "f3"], ["g8", "f6"], ["f3", "g1"], ["f6", "g8"]]) {
        pos = play(pos, from, to);
        history.push(positionKey(pos));
      }
    }
    expect(gameState(pos, history)).toEqual({ status: "draw", reason: "threefold repetition" });
  });

  it("allows en passant only on the very next move", () => {
    let pos = fromFen("4k3/8/8/8/1p6/8/P7/4K3 w - - 0 1");
    pos = play(pos, "a2", "a4");
    expect(legalMoves(pos).some((m) => m.enPassant)).toBe(true);
    pos = play(pos, "e8", "d8");
    pos = play(pos, "e1", "d1");
    expect(legalMoves(pos).some((m) => m.enPassant)).toBe(false);
  });
});
