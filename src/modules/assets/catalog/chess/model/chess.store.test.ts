import { beforeEach, describe, expect, it } from "vitest";
import { LESSONS } from "../content/lessons";
import { fromSan, parseSquare } from "../lib/notation";
import { legalMoves, makeMove, type Kind } from "../lib/rules";
import { findGrip, sliceUp } from "../lib/grip";
import { shapeGeometry } from "../lib/shapes";
import { allReplays, latest, useChessStore, yourTurn } from "./chess.store";

const store = () => useChessStore.getState();
const play = (...sans: string[]) => sans.forEach((san) => store().play(fromSan(latest(store()).position, san)!));

beforeEach(() => store().start({ you: "w", variant: "standard", clock: "off" }));

describe("a game", () => {
  it("counts only your moves, and undo goes back to your last one", () => {
    const before = store().yourMoves;
    play("e4", "c6", "d4");
    expect(store().yourMoves - before).toBe(2);
    expect(yourTurn(store())).toBe(false);
    store().undo();
    expect(store().line).toHaveLength(3);
    expect(yourTurn(store())).toBe(true);
    store().undo();
    expect(store().line).toHaveLength(1);
  });

  it("records a win once", () => {
    const { won, finished } = store();
    play("e4", "e5", "Qh5", "Nc6", "Bc4", "Nf6", "Qxf7#");
    expect(store().result).toMatchObject({ over: true, winner: "w", reason: "checkmate" });
    store().resign();
    expect([store().won - won, store().finished - finished]).toEqual([1, 1]);
  });

  it("asks what a pawn should become", () => {
    play("a4", "b5", "axb5", "a6", "bxa6", "Bb7", "axb7", "h6");
    store().pick(parseSquare("b7"));
    store().pick(parseSquare("a8"));
    expect(store().promoting).not.toBeNull();
    store().promote("n");
    expect(latest(store()).san).toBe("bxa8=N");
  });

  it("loses on time, and the clock waits for the first move", () => {
    store().start({ you: "w", clock: "5+3" });
    store().tick(400_000);
    expect(store().result.over).toBe(false);
    play("e4");
    store().tick(400_000);
    expect(store().result).toMatchObject({ over: true, winner: "w", reason: "time" });
  });

  it("ends King of the Hill on the hill and Three-check at the third check", () => {
    store().start({ you: "w", variant: "hill" });
    play("e4", "a6", "Ke2", "a5", "Kd3", "a4", "Kc4", "a3", "Kd5");
    expect(store().result).toMatchObject({ over: true, winner: "w" });
    store().start({ you: "w", variant: "threeCheck" });
    play("e4", "e5", "Bc4", "Nc6", "Bxf7+", "Kxf7", "Qh5+", "g6", "Qxg6+");
    expect(store().result).toMatchObject({ over: true, winner: "w" });
  });
});

describe("watching and learning", () => {
  it("steps through every game and back", () => {
    for (const game of allReplays) {
      store().openReplay(game.id);
      const total = store().replay!.moves.length;
      for (let i = 0; i < total; i++) {
        store().step(1);
        const { hand } = store();
        if (hand) store().play(hand);
      }
      expect(store().line).toHaveLength(total + 1);
      store().step(-1);
      expect(store().line).toHaveLength(total);
    }
  });

  it("can finish every lesson", () => {
    for (const lesson of LESSONS) {
      lesson.steps.forEach((step, i) => {
        store().openLesson(lesson.id, i);
        const { hand } = store();
        if (hand) store().play(hand);
        if (step.ask) store().answer(step.ask.answer);
        else if (step.stars) {
          // Shortest way round the stars, one at a time.
          for (const star of step.stars) {
            const goal = parseSquare(star);
            const { position } = latest(store());
            const queue = [{ position, path: [] as ReturnType<typeof legalMoves> }];
            const seen = new Set<string>();
            let path: ReturnType<typeof legalMoves> | null = null;
            while (queue.length && !path) {
              const now = queue.shift()!;
              for (const m of legalMoves(now.position)) {
                const next = makeMove(now.position, m);
                next.turn = position.turn;
                const key = next.board.map((p) => (p ? p.color + p.kind : "-")).join("");
                if (seen.has(key)) continue;
                seen.add(key);
                if (m.to === goal) path = [...now.path, m];
                else if (now.path.length < 3) queue.push({ position: next, path: [...now.path, m] });
              }
            }
            for (const m of path!) if (store().lesson!.status !== "done") store().play(m);
          }
        } else {
          for (const m of legalMoves(latest(store()).position)) {
            if (store().lesson!.status === "done") break;
            store().play(m);
          }
        }
        expect(store().lesson!.status, `${lesson.id} ${i + 1}`).toBe("done");
      });
      expect(store().lessonsDone).toContain(lesson.id);
    }
  });
});

describe("grips", () => {
  it.each(["club", "modern"] as const)("%s pieces are held somewhere narrow, off the board", (shape) => {
    for (const kind of ["p", "n", "b", "r", "q", "k"] as Kind[]) {
      const geometry = shapeGeometry(shape, kind);
      const { position } = geometry.attributes;
      geometry.computeBoundingBox();
      const height = geometry.boundingBox!.max.y;
      const grip = findGrip(sliceUp(position.array, height), height);
      expect(grip.y, kind).toBeGreaterThan(0.02);
      expect(grip.y, kind).toBeLessThan(height);
      const [x, z] = grip.thin ?? [1, 0];
      expect(grip.half(x, z), kind).toBeGreaterThan(0.003);
      expect(grip.half(x, z), kind).toBeLessThan(0.0165);
    }
  });
});
