import { chess } from "@/modules/assets";
import { Choice, focusRing, Heading, plain } from "./parts";

const { useChessStore, BOARDS, PIECE_LOOKS, PRESETS, SHAPES } = chess;
const tile = (on: boolean) => `flex items-center gap-2 rounded-[4px] p-1.5 text-left text-[13px] font-medium ring-1 ${focusRing} ${on ? "bg-[#ffe2ab] text-[#3a2400] ring-[#e08300]" : "bg-white/80 ring-black/10 hover:ring-[#e08300]/60"}`;

/** Boards and pieces, picked separately, or a pair that goes well together. */
export function LooksTab() {
  const looks = useChessStore((s) => s.looks);
  const setLooks = useChessStore((s) => s.setLooks);
  return (
    <>
      <Heading>Sets that go together</Heading>
      <div className="grid grid-cols-3 gap-1.5">
        {PRESETS.map((p) => (
          <button key={p.name} type="button" className={`${plain} px-1!`} aria-pressed={p.looks.board === looks.board && p.looks.pieces === looks.pieces && p.looks.shape === looks.shape} onClick={() => setLooks(p.looks)}>
            {p.name}
          </button>
        ))}
      </div>
      <Heading>Board</Heading>
      <div role="group" aria-label="Board" className="grid grid-cols-2 gap-1.5">
        {BOARDS.map((b) => (
          <button key={b.id} type="button" aria-pressed={b.id === looks.board} className={tile(b.id === looks.board)} onClick={() => setLooks({ board: b.id })}>
            <span
              aria-hidden
              className="h-9 w-9 shrink-0 rounded-[3px] ring-2"
              style={{ background: `conic-gradient(${b.dark} 25%, ${b.light} 0 50%, ${b.dark} 0 75%, ${b.light} 0) 0 0/18px 18px`, ["--tw-ring-color" as string]: b.frame }}
            />
            {b.name}
          </button>
        ))}
      </div>
      <Heading>Pieces</Heading>
      <div role="group" aria-label="Pieces" className="grid grid-cols-2 gap-1.5">
        {PIECE_LOOKS.map((p) => (
          <button key={p.id} type="button" aria-pressed={p.id === looks.pieces} className={tile(p.id === looks.pieces)} onClick={() => setLooks({ pieces: p.id })}>
            <span aria-hidden className="flex shrink-0">
              {(["w", "b"] as const).map((c, i) => (
                <span key={c} className={`h-7 w-7 rounded-full ring-1 ring-black/25 ${i ? "-ml-2.5" : ""}`} style={{ background: p.finish?.[c].color ?? (c === "w" ? "#efece6" : "#33363b") }} />
              ))}
            </span>
            {p.name}
          </button>
        ))}
      </div>
      <Heading>Shape</Heading>
      <Choice label="Shape of the pieces" value={looks.shape} options={SHAPES} columns={2} onPick={(shape) => setLooks({ shape })} />
      <label className="mt-4 flex min-h-10 items-center gap-2.5 text-[14px] font-medium">
        <input type="checkbox" checked={looks.coordinates} onChange={(e) => setLooks({ coordinates: e.target.checked })} className={`h-5 w-5 accent-[#e08300] ${focusRing}`} />
        Letters and numbers on the board
      </label>
    </>
  );
}
