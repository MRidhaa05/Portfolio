"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CLOCKS, LEVELS, type ClockId, type LevelId } from "../content/opponent";
import { LESSONS } from "../content/lessons";
import { FAMOUS_GAMES, OPENING_LESSONS, type Replay } from "../content/replays";
import { movePieces, piecesOf, type ChessPiece } from "../lib/board";
import { openingName } from "../lib/book";
import { DEFAULT_LOOKS, type Looks } from "../lib/looks";
import { fromFen, fromSan, isMate, parseSquare, playSan, squareName, toSan } from "../lib/notation";
import { inCheck, initialPosition, legalMoves, makeMove, other, positionKey, type Color, type Move, type Position } from "../lib/rules";
import { countCheck, outcome, type Checks, type Outcome, type VariantId } from "../lib/variants";

/** The board after each move. The first one is the starting position, with no move. */
export interface Moment {
  position: Position;
  key: string;
  pieces: ChessPiece[];
  checks: Checks;
  move: Move | null;
  san: string;
  opening?: string;
}
export type Promotion = NonNullable<Move["promotion"]>;
/** `game`: against him. `replay`: stepping through a game. `lesson`: learning the rules. */
export type Activity = "game" | "replay" | "lesson";

interface ChessState {
  activity: Activity;
  /** Your colour. */
  you: Color;
  variant: VariantId;
  level: LevelId;
  clock: ClockId;
  line: Moment[];
  result: Outcome;
  /** Has a game been started (the board is just standing there until then)? */
  started: boolean;
  /** Square of the piece you've picked up. */
  selected: number | null;
  promoting: { from: number; to: number } | null;
  /** The move he is making with his hand right now. It counts once the piece is down. */
  hand: Move | null;
  thinking: boolean;
  hint: { from: number; to: number } | null;
  /** Milliseconds left, with the clock on. */
  time: Record<Color, number>;
  /** How many moves you've made, games you've finished and won (only ever go up; quests watch them). */
  yourMoves: number;
  finished: number;
  won: number;
  replay: { game: Replay; moves: Move[]; playing: boolean } | null;
  lesson: { id: string; step: number; stars: string[]; status: "try" | "retry" | "done"; answer: number | null } | null;
  /** You are dragging a piece (so the camera holds still). */
  dragging: boolean;
  /** Square picked with the arrow keys. */
  cursor: number | null;

  // --- Kept in this browser ---
  looks: Looks;
  /** From your chair, or as a flat board seen from straight above. */
  view: "seat" | "flat";
  sound: boolean;
  record: { won: number; lost: number; drawn: number };
  lessonsDone: string[];

  start: (options?: { you?: Color | "random"; variant?: VariantId; level?: LevelId; clock?: ClockId }) => void;
  pick: (square: number) => void;
  drop: () => void;
  promote: (kind: Promotion) => void;
  /** Plays a move on the board (yours, or his once his hand has made it). */
  play: (move: Move) => void;
  setHand: (move: Move | null) => void;
  undo: () => void;
  resign: () => void;
  tick: (ms: number) => void;
  /** Back to a fresh board, nothing going on. */
  clear: () => void;
  openReplay: (id: string) => void;
  step: (by: 1 | -1) => void;
  openLesson: (id: string, step?: number) => void;
  answer: (option: number) => void;
  setLooks: (looks: Partial<Looks>) => void;
}

/** Half-moves before a resignation counts as a finished game. */
const EARLY = 20;
const START_CHECKS: Checks = { w: 0, b: 0 };
const PLAYING: Outcome = { over: false, check: false };

function firstMoment(position: Position): Moment {
  return { position, key: positionKey(position), pieces: piecesOf(position), checks: START_CHECKS, move: null, san: "" };
}
function nextMoment(now: Moment, move: Move): Moment {
  const position = makeMove(now.position, move);
  const key = positionKey(position);
  return {
    position,
    key,
    pieces: movePieces(now.pieces, move),
    checks: countCheck(position, now.checks),
    move,
    san: toSan(now.position, move),
    opening: openingName(key) ?? now.opening,
  };
}

export const latest = (s: Pick<ChessState, "line">) => s.line[s.line.length - 1];
/** May you move a piece right now? */
export function yourTurn(s: Omit<ChessState, "time">) {
  if (s.hand || s.result.over) return false;
  if (s.activity === "game") return s.started && latest(s).position.turn === s.you;
  return s.activity === "lesson" && s.lesson?.status !== "done" && !lessonStep(s)?.ask && !s.thinking;
}
/** Is he to move (thinking about it, or playing his part of a replay)? */
export const hisTurn = (s: ChessState) => s.activity === "game" && s.started && !s.result.over && latest(s).position.turn !== s.you;

export const lessonOf = (id: string | undefined) => LESSONS.find((l) => l.id === id);
export const lessonStep = (s: Pick<ChessState, "lesson">) => (s.lesson ? lessonOf(s.lesson.id)?.steps[s.lesson.step] : undefined);
export const allReplays = [...OPENING_LESSONS, ...FAMOUS_GAMES];
/** The board is turned so your side is nearest you. */
export const isFlipped = (s: Pick<ChessState, "you">) => s.you === "b";

const settled = { selected: null, promoting: null, hand: null, thinking: false, hint: null, cursor: null } as const;

export const useChessStore = create<ChessState>()(
  persist(
    (set, get) => {
      /** Ends the game and counts it, once. */
      const finish = (result: Outcome) => {
        const s = get();
        if (!result.over || s.activity !== "game" || s.result.over) return;
        const mine = result.winner === s.you;
        set({
          ...settled,
          result,
          // Giving up in the first few moves isn't a game finished.
          finished: s.finished + (result.reason === "resignation" && s.line.length <= EARLY ? 0 : 1),
          won: s.won + (mine ? 1 : 0),
          record: {
            won: s.record.won + (mine ? 1 : 0),
            lost: s.record.lost + (result.winner && !mine ? 1 : 0),
            drawn: s.record.drawn + (result.winner ? 0 : 1),
          },
        });
      };

      /** What a move means for the lesson step on the board. */
      const learn = (move: Move, next: Moment) => {
        const { lesson } = get();
        const step = lessonStep(get());
        if (!lesson || !step) return;
        const before = latest(get());
        // You always play the same side: hand the turn straight back while collecting stars.
        const yours = { ...next, position: { ...next.position, turn: move.color, ep: null } };
        if (step.stars) {
          const at = squareName(move.to);
          const stars = step.stars.includes(at) && !lesson.stars.includes(at) ? [...lesson.stars, at] : lesson.stars;
          const done = stars.length === step.stars.length;
          set({ ...settled, line: [yours], lesson: { ...lesson, stars, status: done ? "done" : "try" } });
          if (done) complete();
          return;
        }
        const right = {
          capture: !!move.captured && (!step.take || move.to === parseSquare(step.take)),
          check: inCheck(next.position),
          escape: true,
          mate: isMate(next.position),
          castle: !!move.castle,
          enPassant: !!move.enPassant,
          promote: !!move.promotion,
        }[step.goal ?? "escape"];
        if (right) {
          set({ ...settled, line: [next], lesson: { ...lesson, status: "done" } });
          complete();
        } else set({ ...settled, line: [{ ...before }], lesson: { ...lesson, status: "retry" } });
      };
      const complete = () => {
        const { lesson, lessonsDone } = get();
        const all = lessonOf(lesson?.id);
        if (lesson && all && lesson.step === all.steps.length - 1 && !lessonsDone.includes(all.id)) set({ lessonsDone: [...lessonsDone, all.id] });
      };

      return {
        activity: "game",
        you: "w",
        variant: "standard",
        level: "club",
        clock: "off",
        line: [firstMoment(initialPosition())],
        result: PLAYING,
        started: false,
        ...settled,
        time: { w: 0, b: 0 },
        yourMoves: 0,
        finished: 0,
        won: 0,
        replay: null,
        lesson: null,
        dragging: false,
        looks: DEFAULT_LOOKS,
        view: "seat",
        sound: true,
        record: { won: 0, lost: 0, drawn: 0 },
        lessonsDone: [],

        start: (options = {}) => {
          const s = get();
          const you = options.you === "random" ? (Math.random() < 0.5 ? "w" : "b") : (options.you ?? s.you);
          const clock = options.clock ?? s.clock;
          const minutes = CLOCKS.find((c) => c.id === clock)!.minutes * 60_000;
          set({
            ...settled,
            activity: "game",
            started: true,
            you,
            clock,
            variant: options.variant ?? s.variant,
            level: options.level ?? s.level,
            line: [firstMoment(initialPosition())],
            result: PLAYING,
            time: { w: minutes, b: minutes },
            replay: null,
            lesson: null,
          });
        },

        pick: (square) => {
          const s = get();
          if (!yourTurn(s) || s.promoting) return;
          const { position } = latest(s);
          const piece = position.board[square];
          if (s.selected === null || s.selected === square) {
            set({ selected: s.selected === null && piece?.color === position.turn ? square : null });
            return;
          }
          const moves = legalMoves(position).filter((m) => m.from === s.selected && m.to === square);
          if (!moves.length) set({ selected: piece?.color === position.turn ? square : null });
          else if (moves[0].promotion) set({ promoting: { from: s.selected, to: square } });
          else get().play(moves[0]);
        },
        drop: () => set({ selected: null, promoting: null }),
        promote: (kind) => {
          const s = get();
          const move = s.promoting && legalMoves(latest(s).position).find((m) => m.from === s.promoting!.from && m.to === s.promoting!.to && m.promotion === kind);
          if (move) get().play(move);
          else set({ promoting: null });
        },

        play: (move) => {
          const s = get();
          const next = nextMoment(latest(s), move);
          if (s.activity === "lesson") {
            // His part of the set-up (the pawn that jumps past yours), or yours.
            if (s.thinking) set({ ...settled, line: [next] });
            else learn(move, next);
            return;
          }
          const line = [...s.line, next];
          const bonus = CLOCKS.find((c) => c.id === s.clock)!.bonus * 1000;
          set({
            ...settled,
            line,
            time: { ...s.time, [move.color]: s.time[move.color] + bonus },
            yourMoves: s.yourMoves + (s.activity === "game" && move.color === s.you ? 1 : 0),
          });
          if (s.activity !== "game") return;
          const result = outcome(next.position, line.map((m) => m.key), s.variant, next.checks);
          if (result.over) finish(result);
          else set({ result });
        },
        setHand: (hand) => set({ hand, thinking: false, selected: null }),

        undo: () => {
          const s = get();
          if (s.activity !== "game") return;
          // Back to before your own last move.
          let end = s.line.length - 1;
          while (end > 0 && s.line[end - 1].position.turn !== s.you) end--;
          if (end <= 0) return;
          const line = s.line.slice(0, end);
          const { position } = line[line.length - 1];
          set({ ...settled, line, result: { over: false, check: inCheck(position) } });
        },
        resign: () => finish({ over: true, winner: other(get().you), reason: "resignation" }),
        tick: (ms) => {
          const s = get();
          if (s.clock === "off" || s.activity !== "game" || !s.started || s.result.over || s.line.length < 2) return;
          const { turn, board } = latest(s).position;
          const left = Math.max(0, s.time[turn] - ms);
          set({ time: { ...s.time, [turn]: left } });
          if (left > 0) return;
          // Out of time loses, unless the other side has nothing left to mate with.
          const canMate = board.some((p) => p && p.color !== turn && p.kind !== "k");
          finish({ over: true, winner: canMate ? other(turn) : null, reason: "time" });
        },

        clear: () => set({ ...settled, activity: "game", started: false, you: "w", line: [firstMoment(initialPosition())], result: PLAYING, replay: null, lesson: null }),
        openReplay: (id) => {
          const game = allReplays.find((g) => g.id === id);
          if (!game) return;
          const moves = playSan(initialPosition(), game.moves.split(" ")).map((p) => p.move);
          set({ ...settled, activity: "replay", you: other(game.side), line: [firstMoment(initialPosition())], result: PLAYING, started: false, replay: { game, moves, playing: false }, lesson: null });
        },
        step: (by) => {
          const s = get();
          if (!s.replay) return;
          if (by < 0) {
            // A move still in his hand is simply taken back.
            set({ ...settled, line: s.hand || s.line.length < 2 ? s.line : s.line.slice(0, -1), replay: { ...s.replay, playing: false } });
            return;
          }
          const move = s.replay.moves[s.line.length - 1];
          if (!move || s.hand) return;
          // His side he plays by hand, the other side moves by itself.
          if (move.color === s.replay.game.side) set({ hand: move });
          else get().play(move);
        },

        openLesson: (id, index = 0) => {
          const step = lessonOf(id)?.steps[index];
          if (!step) return;
          const position = fromFen(step.fen);
          const reply = step.reply ? fromSan(position, step.reply) : null;
          set({
            ...settled,
            activity: "lesson",
            started: false,
            result: PLAYING,
            you: reply ? other(position.turn) : step.ask ? "w" : position.turn,
            line: [firstMoment(position)],
            lesson: { id, step: index, stars: [], status: "try", answer: null },
            replay: null,
            hand: reply,
            thinking: !!reply,
          });
        },
        answer: (option) => {
          const { lesson } = get();
          const ask = lessonStep(get())?.ask;
          if (!lesson || !ask) return;
          set({ lesson: { ...lesson, answer: option, status: option === ask.answer ? "done" : "retry" } });
          if (option === ask.answer) complete();
        },

        setLooks: (looks) => set((s) => ({ looks: { ...s.looks, ...looks } })),
      };
    },
    {
      name: "room-chess",
      version: 1,
      // The page is also rendered on the server: loaded after mounting (see ChessSet).
      skipHydration: true,
      partialize: ({ looks, view, sound, record, lessonsDone, level, variant, clock }) => ({ looks, view, sound, record, lessonsDone, level, variant, clock }),
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<ChessState>;
        return { ...current, ...s, view: s.view === "flat" ? "flat" : "seat", looks: { ...current.looks, ...s.looks }, level: LEVELS.some((l) => l.id === s.level) ? s.level! : current.level };
      },
    },
  ),
);
