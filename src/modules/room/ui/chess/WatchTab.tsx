import { useEffect } from "react";
import { chess } from "@/modules/assets";
import { Heading, plain, primary } from "./parts";
import { Moves } from "./PlayTab";

const { useChessStore, FAMOUS_GAMES, OPENING_LESSONS, OPPONENT } = chess;
/** How long each move stays on the board while it plays by itself (ms); longer when there's something to read. */
const PACE = { move: 700, note: 3800 };

/** The openings he plays, explained move by move, and famous games. */
export function WatchTab() {
  const replay = useChessStore((s) => s.replay);
  const open = useChessStore((s) => s.openReplay);
  if (replay) return <Replay />;
  return (
    <>
      <Heading>What {OPPONENT.name} plays, and why</Heading>
      <Games games={OPENING_LESSONS} onOpen={open} />
      <Heading>Famous games</Heading>
      <Games games={FAMOUS_GAMES} onOpen={open} />
    </>
  );
}

function Games({ games, onOpen }: { games: typeof FAMOUS_GAMES; onOpen: (id: string) => void }) {
  return (
    <ul className="grid gap-1.5">
      {games.map((g) => (
        <li key={g.id}>
          <button type="button" onClick={() => onOpen(g.id)} className={`${plain} w-full py-2 text-left`}>
            {g.title}
            <span className="block text-[12.5px] font-normal">{g.detail}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Replay() {
  const s = useChessStore();
  const { game, moves, playing } = s.replay!;
  const at = s.line.length - 1;
  const end = at >= moves.length;
  // Notes belong to a move; the latest one stays up until the next.
  const keys = Array.from({ length: at }, (_, i) => `${(i >> 1) + 1}${i % 2 ? "b" : "w"}`);
  const note = keys.reverse().map((k) => game.notes[k]).find(Boolean);
  const fresh = at > 0 && !!game.notes[keys[0]];
  const busy = s.hand !== null;

  useEffect(() => {
    if (!playing || busy || end) return;
    const timer = window.setTimeout(() => useChessStore.getState().step(1), fresh ? PACE.note : PACE.move);
    return () => window.clearTimeout(timer);
  }, [playing, busy, end, fresh, at]);

  const setPlaying = (on: boolean) => useChessStore.setState((now) => (now.replay ? { replay: { ...now.replay, playing: on } } : {}));
  return (
    <>
      <h3 className="text-[17px] leading-snug font-semibold text-[#3f3f45]">{game.title}</h3>
      <p className="text-[13px]">{game.detail}</p>
      <p aria-live="polite" className="mt-2.5 min-h-[4.2rem] shrink-0 text-[14.5px] leading-relaxed text-[#3f3f45]">
        {note ?? "Step through it, or press Play and watch."}
      </p>
      <div className="mt-2 grid shrink-0 grid-cols-3 gap-1.5">
        <button type="button" className={plain} disabled={at === 0 && !busy} onClick={() => s.step(-1)}>
          ← Back
        </button>
        <button type="button" className={plain} disabled={end} onClick={() => setPlaying(!playing)}>
          {playing && !end ? "Pause" : "Play"}
        </button>
        <button type="button" className={primary} disabled={end || busy} onClick={() => s.step(1)}>
          Next →
        </button>
      </div>
      <Moves />
      <button type="button" className={`${plain} mt-2 shrink-0`} onClick={s.clear}>
        All games
      </button>
    </>
  );
}
