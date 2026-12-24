import { describe, expect, it } from "vitest";
import { LESSONS } from "../content/lessons";
import { HABITS, OPENINGS } from "../content/openings";
import { FAMOUS_GAMES, OPENING_LESSONS } from "../content/replays";
import { bookMove, buildBook, openingName } from "./book";
import { fromFen, fromSan, isMate, parseSquare, playSan, toSan } from "./notation";
import { gameState, inCheck, initialPosition, legalMoves, makeMove, positionKey } from "./rules";
import { outcome } from "./variants";

const words = (moves: string) => moves.replace(/\{[^}]*\}/g, "").trim().split(/\s+/);

describe("notation", () => {
  it("writes and reads back every move, telling twins apart", () => {
    for (const fen of ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", "4k3/8/8/8/Q6Q/8/8/Q3K3 w - - 0 1", "1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1"]) {
      const pos = fromFen(fen);
      const all = legalMoves(pos).map((m) => toSan(pos, m));
      expect(new Set(all).size).toBe(all.length);
      for (const san of all) expect(toSan(pos, fromSan(pos, san)!)).toBe(san);
    }
  });
});

describe("the opening book", () => {
  it("has only legal moves", () => {
    for (const line of OPENINGS) expect(() => playSan(initialPosition(), words(line.moves)), line.moves).not.toThrow();
    expect(() => buildBook(OPENINGS)).not.toThrow();
  });

  it("mostly plays the London with White and always the Caro-Kann against 1.e4", () => {
    let london = 0;
    for (let i = 0; i < 400; i++) {
      const first = bookMove(initialPosition())!;
      if (first !== "d4") continue;
      const after = playSan(initialPosition(), ["d4", "d5"]).at(-1)!.after;
      if (bookMove(after) === "Bf4") london++;
    }
    expect(london).toBeGreaterThan(160);
    const e4 = playSan(initialPosition(), ["e4"]).at(-1)!.after;
    for (let i = 0; i < 20; i++) expect(bookMove(e4)).toBe("c6");
  });

  it("knows a position whatever the order of moves", () => {
    const end = (moves: string) => playSan(initialPosition(), moves.split(" ")).at(-1)!.after;
    expect(bookMove(end("e4 c6 Nc3 d5 d4"))).toBe(bookMove(end("e4 c6 d4 d5 Nc3")));
    expect(openingName(positionKey(end("e4 c6 d4 d5 e5")))).toBe("Caro-Kann, Advance");
  });

  it("his habits are written as real squares", () => {
    for (const m of [...HABITS.w.moves, ...HABITS.b.moves]) expect(m).toMatch(/^([a-h][1-8]){2}$/);
  });
});

describe("replays", () => {
  for (const game of [...FAMOUS_GAMES, ...OPENING_LESSONS]) {
    it(`${game.title} is legal from start to finish`, () => {
      const plies = playSan(initialPosition(), words(game.moves));
      plies.forEach((p) => expect(toSan(p.before, p.move)).toBe(p.san)); // checks and mates marked right
      if (FAMOUS_GAMES.includes(game)) expect(isMate(plies.at(-1)!.after)).toBe(true);
      for (const key of Object.keys(game.notes)) expect((Number.parseInt(key) - 1) * 2 + (key.endsWith("w") ? 0 : 1)).toBeLessThan(plies.length);
    });
  }
});

describe("lessons", () => {
  for (const lesson of LESSONS) {
    lesson.steps.forEach((step, i) => {
      it(`${lesson.title}, step ${i + 1} can be done`, () => {
        let pos = fromFen(step.fen);
        if (step.reply) pos = makeMove(pos, fromSan(pos, step.reply)!);
        if (step.ask) {
          expect(step.ask.options[step.ask.answer]).toBeDefined();
          return;
        }
        if (step.stars) {
          // Reach each star in turn, moving only this side.
          for (const star of step.stars) {
            const goal = parseSquare(star);
            const seen = new Set<string>();
            let layer = [pos];
            let found = null;
            while (!found && layer.length) {
              const next = [];
              for (const p of layer)
                for (const m of legalMoves(p)) {
                  const after = { ...makeMove(p, m), turn: p.turn, ep: null };
                  if (m.to === goal) found ??= after;
                  const key = after.board.map((x) => x?.kind ?? ".").join("");
                  if (!seen.has(key)) next.push(after);
                  seen.add(key);
                }
              layer = next;
            }
            expect(found, star).not.toBeNull();
            pos = found!;
          }
          return;
        }
        const moves = legalMoves(pos);
        if (step.goal === "escape") expect(inCheck(pos)).toBe(true);
        const test = {
          capture: (m: (typeof moves)[number]) => !!m.captured && (!step.take || m.to === parseSquare(step.take)),
          check: (m: (typeof moves)[number]) => inCheck(makeMove(pos, m)),
          escape: () => true,
          mate: (m: (typeof moves)[number]) => isMate(makeMove(pos, m)),
          castle: (m: (typeof moves)[number]) => !!m.castle,
          enPassant: (m: (typeof moves)[number]) => !!m.enPassant,
          promote: (m: (typeof moves)[number]) => !!m.promotion,
        }[step.goal!];
        expect(moves.filter(test).length).toBeGreaterThan(0);
        if (lesson.id === "castling" && i === 1) expect(moves.filter(test)).toHaveLength(1);
      });
    });
  }
  it("the stalemate really is one, and the bishop ending really is a draw", () => {
    const at = (id: string) => fromFen(LESSONS.find((l) => l.id === id)!.steps[0].fen);
    expect(gameState(at("stalemate"), []).status).toBe("stalemate");
    expect(gameState(at("draws"), []).status).toBe("draw");
  });
});

describe("other kinds of game", () => {
  const none = { w: 0, b: 0 };
  it("King of the Hill ends when a king gets there", () => {
    const pos = fromFen("7k/8/8/8/4K3/8/8/r7 b - - 0 1");
    expect(outcome(pos, [], "hill", none)).toMatchObject({ over: true, winner: "w" });
    expect(outcome(pos, [], "standard", none)).toMatchObject({ over: false });
  });
  it("Three-check ends on the third", () => {
    const pos = fromFen("4k3/8/8/8/8/8/4Q3/4K3 b - - 0 1");
    expect(outcome(pos, [], "threeCheck", { w: 3, b: 0 })).toMatchObject({ over: true, winner: "w" });
    expect(outcome(pos, [], "threeCheck", { w: 2, b: 0 })).toMatchObject({ over: false, check: true });
  });
});
