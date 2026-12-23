import { useEffect } from "react";
import { chess } from "@/modules/assets";

const ARROWS: Record<string, [number, number]> = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" } as const;

/** Arrow keys walk over the board, Enter picks up and puts down. Returns what a screen reader should say. */
export function useChessKeys() {
  const said = chess.useChessStore((s) => {
    const now = chess.latest(s);
    if (s.cursor !== null) {
      const piece = now.position.board[s.cursor];
      return `${chess.squareName(s.cursor)}, ${piece ? `${piece.color === "w" ? "white" : "black"} ${NAMES[piece.kind]}` : "empty"}`;
    }
    if (s.result.over) return `Game over: ${s.result.reason}.`;
    if (!now.move) return "";
    return `${now.move.color === "w" ? "White" : "Black"} played ${now.san}.${chess.yourTurn(s) ? " Your move." : ""}`;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // In the panel, keys belong to its buttons.
      const { activeElement } = document;
      if (e.ctrlKey || e.metaKey || e.altKey || (activeElement && activeElement !== document.body && activeElement.closest("section, button, input, a"))) return;
      const s = chess.useChessStore.getState();
      const step = ARROWS[e.key];
      const flip = s.you === "b" ? -1 : 1;
      if (step) {
        e.preventDefault();
        const from = s.cursor ?? (s.you === "w" ? 12 : 52);
        const file = Math.min(7, Math.max(0, (from & 7) + (s.cursor === null ? 0 : step[0] * flip)));
        const rank = Math.min(7, Math.max(0, (from >> 3) + (s.cursor === null ? 0 : step[1] * flip)));
        chess.useChessStore.setState({ cursor: rank * 8 + file });
      } else if ((e.key === "Enter" || e.key === " ") && s.cursor !== null) {
        e.preventDefault();
        s.pick(s.cursor);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return said;
}
