import { useEffect, useRef, useState } from "react";
import { chess, type ChessColor } from "@/modules/assets";
import { Choice, Heading, plain, primary } from "./parts";

const { useChessStore, OPPONENT, LEVELS, CLOCKS, VARIANTS } = chess;
const SIDES = [
  { id: "w", name: "White" },
  { id: "b", name: "Black" },
  { id: "random", name: "Random" },
] as const;
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const;
const GLYPH = { p: "♟", n: "♞", b: "♝", r: "♜", q: "♛", k: "♚" } as const;

export function PlayTab({ sheet }: { sheet: boolean }) {
  const playing = useChessStore((s) => s.activity === "game" && s.started);
  const [setup, setSetup] = useState(false);
  return playing && !setup ? <Game sheet={sheet} onNew={() => setSetup(true)} /> : <Setup onDone={() => setSetup(false)} onCancel={playing ? () => setSetup(false) : undefined} />;
}

function Setup({ onDone, onCancel }: { onDone: () => void; onCancel?: () => void }) {
  const s = useChessStore();
  const [side, setSide] = useState<ChessColor | "random">("w");
  const [level, setLevel] = useState(s.level);
  const [variant, setVariant] = useState(s.variant);
  const [clock, setClock] = useState(s.clock);
  const { won, lost, drawn } = s.record;
  return (
    <>
      <p className="text-[17px] leading-snug font-semibold text-[#3f3f45]">Play {OPPONENT.name}</p>
      <p className="mt-0.5 text-[13px]">{OPPONENT.about}</p>
      {won + lost + drawn > 0 && (
        <p className="mt-1 text-[13px]">
          You so far: {won} won, {lost} lost, {drawn} drawn.
        </p>
      )}
      <button
        type="button"
        className={`${primary} mt-3 min-h-11! shrink-0`}
        onClick={() => {
          s.start({ you: side, level, variant, clock });
          onDone();
        }}
      >
        Start game
      </button>
      <Heading>You play</Heading>
      <Choice label="You play" value={side} options={SIDES} onPick={setSide} />
      <Heading>He plays</Heading>
      <Choice label="His strength" value={level} options={LEVELS} onPick={setLevel} />
      <p className="mt-1 text-[12.5px]">{LEVELS.find((l) => l.id === level)!.detail}.</p>
      <Heading>Kind of game</Heading>
      <Choice label="Kind of game" value={variant} options={VARIANTS} onPick={setVariant} columns={1} />
      <p className="mt-1 text-[12.5px]">{VARIANTS.find((v) => v.id === variant)!.goal}</p>
      <Heading>Clock</Heading>
      <Choice label="Clock" value={clock} options={CLOCKS} onPick={setClock} columns={2} />
      {onCancel && (
        <button type="button" className={`${plain} mt-4 shrink-0`} onClick={onCancel}>
          Back to the game
        </button>
      )}
    </>
  );
}

/** What `color` has captured, and how many points up that puts them. */
function Captures({ color }: { color: ChessColor }) {
  const pieces = useChessStore((s) => chess.latest(s).pieces);
  const worth = (c: ChessColor) => pieces.reduce((sum, p) => sum + (p.square !== null && p.color === c ? WORTH[p.kind] : 0), 0);
  const ahead = worth(color) - worth(color === "w" ? "b" : "w");
  const taken = pieces.filter((p) => p.square === null && p.color !== color).sort((a, b) => WORTH[b.kind] - WORTH[a.kind]);
  return (
    <span className="flex min-h-4 flex-wrap items-center text-[14px] leading-4" aria-label={`Captured ${taken.length} pieces${ahead > 0 ? `, ${ahead} points ahead` : ""}`}>
      {taken.map((p) => (
        <span key={p.id} aria-hidden className="-mr-0.5">
          {GLYPH[p.kind]}
        </span>
      ))}
      {ahead > 0 && <span className="ml-1.5 text-[12px] font-semibold">+{ahead}</span>}
    </span>
  );
}

function Plate({ name, color }: { name: string; color: ChessColor }) {
  const on = useChessStore((s) => !s.result.over && chess.latest(s).position.turn === color);
  const clock = useChessStore((s) => (s.clock === "off" ? null : chess.clockText(s.time[color])));
  const checks = useChessStore((s) => (s.variant === "threeCheck" ? chess.latest(s).checks[color] : null));
  return (
    <div
      data-turn={on}
      className={`flex min-w-0 flex-1 items-center gap-2 rounded-[5px] px-2.5 py-1.5 ring-1 transition-colors ${on ? "bg-linear-to-b from-[#ffd88e] to-[#ffb648] text-[#3a2400] ring-[#e08300]" : "bg-white/70 ring-black/10"}`}
    >
      <span aria-hidden className={`h-4 w-4 shrink-0 rounded-full ring-2 ring-[#6e6e75] ${color === "w" ? "bg-white" : "bg-[#26262b]"}`} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] leading-tight font-semibold">
          {name}
          {checks !== null && <span className="font-normal"> · {checks}/3 checks</span>}
        </span>
        <Captures color={color} />
      </span>
      {clock && <span className="text-[17px] font-semibold tabular-nums">{clock}</span>}
    </div>
  );
}

function Game({ sheet, onNew }: { sheet: boolean; onNew: () => void }) {
  const s = useChessStore();
  const now = chess.latest(s);
  const [thinking, setThinking] = useState(false);
  const [sure, setSure] = useState(false);
  const mine = chess.yourTurn(s);
  const his = s.you === "w" ? "b" : "w";
  const { result } = s;
  const cue = result.over
    ? result.winner === null
      ? "Draw"
      : result.winner === s.you
        ? "You win"
        : `${OPPONENT.name} wins`
    : mine
      ? result.check
        ? "You're in check"
        : "Your move"
      : s.hand
        ? `${OPPONENT.name} is moving`
        : `${OPPONENT.name} is thinking`;

  return (
    <>
      <div className={`flex shrink-0 gap-2 ${sheet ? "" : "flex-col"}`}>
        <Plate name={OPPONENT.name} color={his} />
        <Plate name="You" color={s.you} />
      </div>
      <div className="mt-2.5 flex shrink-0 items-baseline justify-between gap-3">
        <p className={`text-[17px] font-semibold ${mine || result.over ? "text-[#8f5000]" : "text-[#3f3f45]"}`}>{cue}</p>
        {result.over ? <p className="text-[13px]">by {result.reason}</p> : now.opening && s.variant === "standard" && <p className="truncate text-right text-[13px]">{now.opening}</p>}
      </div>
      {result.over ? (
        <div className="mt-2 grid shrink-0 grid-cols-2 gap-1.5">
          <button type="button" className={primary} onClick={() => s.start({ you: his })}>
            Rematch as {his === "w" ? "White" : "Black"}
          </button>
          <button type="button" className={plain} onClick={onNew}>
            New game
          </button>
        </div>
      ) : (
        <div className="mt-2 grid shrink-0 grid-cols-4 gap-1.5">
          <button type="button" className={`${plain} px-1!`} disabled={s.line.length < 2 || (s.line.length === 2 && s.you === "b")} onClick={s.undo}>
            Undo
          </button>
          <button
            type="button"
            className={`${plain} px-1!`}
            disabled={!mine || thinking}
            onClick={() => {
              setThinking(true);
              void chess.askForHint().finally(() => setThinking(false));
            }}
          >
            {thinking ? "…" : "Hint"}
          </button>
          <button
            type="button"
            className={`${sure ? primary : plain} px-1!`}
            onBlur={() => setSure(false)}
            onClick={() => {
              if (sure) s.resign();
              setSure(!sure);
            }}
          >
            {sure ? "Sure?" : "Resign"}
          </button>
          <button type="button" className={`${plain} px-1!`} onClick={onNew}>
            New
          </button>
        </div>
      )}
      <Moves />
    </>
  );
}

/** The game so far in normal notation, newest in view. */
export function Moves() {
  const line = useChessStore((s) => s.line);
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [line]);
  const rows: [string, string?][] = [];
  line.slice(1).forEach((m, i) => (i % 2 ? (rows[rows.length - 1][1] = m.san) : rows.push([m.san])));
  if (!rows.length) return <p className="mt-3 text-[13px]">Click a piece to see where it can go, or drag it there.</p>;
  const last = line.length - 2;
  return (
    <ol aria-label="Moves" tabIndex={0} className="mt-2.5 sao-scroll min-h-24 flex-1 overflow-y-auto rounded-[4px] bg-white/60 py-1 text-[13.5px] ring-1 ring-black/10">
      {rows.map(([w, b], i) => (
        <li key={i} ref={i === rows.length - 1 ? end : null} className="grid grid-cols-[2.6rem_1fr_1fr] px-2 py-0.5 tabular-nums odd:bg-black/[0.03]">
          <span>{i + 1}.</span>
          <span className={`text-[#2f2f34] ${last === i * 2 ? "font-bold" : ""}`}>{w}</span>
          <span className={`text-[#2f2f34] ${last === i * 2 + 1 ? "font-bold" : ""}`}>{b}</span>
        </li>
      ))}
    </ol>
  );
}
