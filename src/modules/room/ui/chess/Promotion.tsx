import { chess } from "@/modules/assets";
import { CHESS_PANEL } from "../../lib/chessView";
import { saoPanel } from "../menu/styles";
import { plain } from "./parts";

const KINDS = [
  { id: "q", name: "Queen" },
  { id: "r", name: "Rook" },
  { id: "b", name: "Bishop" },
  { id: "n", name: "Knight" },
] as const;

/** Your pawn made it across: what should it become? */
export function Promotion({ sheet }: { sheet: boolean }) {
  const open = chess.useChessStore((s) => s.promoting !== null);
  const promote = chess.useChessStore((s) => s.promote);
  if (!open) return null;
  return (
    <div role="dialog" aria-label="Promote your pawn" className={`${saoPanel} pointer-events-auto absolute top-16 left-1/2 w-[min(340px,92vw)] -translate-x-1/2 p-3`} style={sheet ? undefined : { marginLeft: -CHESS_PANEL.width / 2 }}>
      <p className="mb-2 text-[14px] font-semibold">Your pawn becomes a…</p>
      <div className="grid grid-cols-4 gap-1.5">
        {KINDS.map((k, i) => (
          <button key={k.id} type="button" autoFocus={i === 0} onClick={() => promote(k.id)} className={`${plain} px-1!`}>
            {k.name}
          </button>
        ))}
      </div>
    </div>
  );
}
