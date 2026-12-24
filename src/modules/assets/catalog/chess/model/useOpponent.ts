"use client";

import { useEffect } from "react";
import { HABITS } from "../content/openings";
import { LEVELS } from "../content/opponent";
import { bookMove } from "../lib/book";
import { askEngine } from "../lib/engineClient";
import { fromSan, squareName } from "../lib/notation";
import { legalMoves, makeMove, positionKey } from "../lib/rules";
import { hisTurn, latest, useChessStore, type Moment } from "./chess.store";

/** Moves that would bring the same position up for the third time. */
function repeats(line: Moment[]) {
  const { position } = line[line.length - 1];
  const seen = new Map<string, number>();
  for (const m of line) seen.set(m.key, (seen.get(m.key) ?? 0) + 1);
  if (![...seen.values()].some((n) => n >= 2)) return [];
  return legalMoves(position)
    .filter((m) => (seen.get(positionKey(makeMove(position, m))) ?? 0) >= 2)
    .map((m) => squareName(m.from) + squareName(m.to));
}

/** The engine's move for whoever is to play. */
async function choose(line: Moment[], options: { time: number; depth: number; margin: number }, habits: boolean) {
  const { variant } = useChessStore.getState();
  const { position, checks } = line[line.length - 1];
  const { until, moves } = HABITS[position.turn];
  const found = await askEngine(position, {
    ...options,
    variant,
    checks,
    drawn: repeats(line),
    ...(habits && variant === "standard" && position.fullmove <= until ? { favourites: moves } : {}),
  });
  return found && (legalMoves(position).find((m) => m.from === found.from && m.to === found.to && m.promotion === found.promotion) ?? null);
}

/** Thinks and answers whenever it's his turn (and you are at the table). */
export function useOpponent(active: boolean) {
  const line = useChessStore((s) => s.line);
  const his = useChessStore(hisTurn);
  const waiting = useChessStore((s) => s.hand === null);

  useEffect(() => {
    if (!active || !his || !waiting) return;
    let cancelled = false;
    useChessStore.setState({ thinking: true });
    const { level: id, variant } = useChessStore.getState();
    const level = LEVELS.find((l) => l.id === id)!;
    const { position } = line[line.length - 1];
    const book = variant === "standard" || position.fullmove < 4 ? bookMove(position) : null;
    // Book moves come quickly; otherwise he takes a moment, even when he sees it at once.
    const [least, most] = book ? [600, 1300] : level.pause;
    const pause = new Promise((done) => setTimeout(done, line.length === 1 ? 900 : least + Math.random() * (most - least)));
    const move = book ? Promise.resolve(fromSan(position, book)) : choose(line, level, true);
    void Promise.all([move, pause]).then(([m]) => {
      if (!cancelled && m) useChessStore.getState().setHand(m);
    });
    return () => {
      cancelled = true;
      useChessStore.setState({ thinking: false });
    };
  }, [active, his, waiting, line]);
}

/** Shows you a good move. */
export async function askForHint() {
  const s = useChessStore.getState();
  const { line } = s;
  if (s.activity !== "game" || latest(s).position.turn !== s.you || s.result.over) return;
  const move = await choose(line, { time: 700, depth: 40, margin: 0 }, false);
  if (move && useChessStore.getState().line === line) useChessStore.setState({ hint: { from: move.from, to: move.to }, selected: null });
}
