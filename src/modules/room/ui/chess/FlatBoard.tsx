import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { chess } from "@/modules/assets";
import { useReducedMotion } from "@/shared/three";
import { flatArea } from "../../lib/chessView";
import { listenForTurns } from "../../lib/turnGestures";
import { PieceIcon } from "./PieceIcon";

/** Border around the squares, in squares (matches FLAT_HALF in lib/chessView.ts). */
const RIM = 0.4;
const SIZE = 8 + RIM * 2;
const SQUARES = Array.from({ length: 64 }, (_, i) => i);
const STAR = "M0-.32L.09-.1.32-.09.14.06.2.29 0 .16-.2.29-.14.06-.32-.09-.09-.1z";
/** The marble the carved set comes in. */
const MARBLE = { w: "#efece6", b: "#33363b" };

const subscribe = (onChange: () => void) => {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
};
const useArea = () => {
  const size = useSyncExternalStore(subscribe, () => `${window.innerWidth} ${window.innerHeight}`, () => "1366 768");
  const [width, height] = size.split(" ").map(Number);
  return flatArea(width, height);
};

/**
 * The board drawn flat, seen from straight above, with the same colours as the one on the
 * table. It lies exactly over the 3D board, so one fades into the other. Played by click
 * or drag, like the real one.
 */
export function FlatBoard({ on }: { on: boolean }) {
  const s = chess.useChessStore();
  const reduced = useReducedMotion();
  const [left, top, size] = useArea();
  const svg = useRef<SVGSVGElement>(null);
  const press = useRef<{ square: number; again: boolean; x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{ square: number; x: number; y: number } | null>(null);
  const [over, setOver] = useState<number | null>(null);

  useEffect(() => (on ? listenForTurns(svg.current!, () => !chess.useChessStore.getState().dragging) : undefined), [on]);

  const { position, pieces, move } = chess.latest(s);
  const flipped = chess.isFlipped(s);
  const mine = on && chess.yourTurn(s);
  const look = chess.boardLook(s.looks.board);
  const finish = chess.pieceLook(s.looks.pieces).finish;
  const moves = mine ? chess.legalMoves(position) : [];
  const targets = new Map(moves.filter((m) => m.from === s.selected).map((m) => [m.to, m.captured !== undefined]));
  const stars = (chess.lessonStep(s)?.stars ?? []).filter((name) => !s.lesson?.stars.includes(name)).map(chess.parseSquare);
  const last = move && s.activity !== "lesson" ? [move.from, move.to] : [];
  const check = chess.inCheck(position) ? chess.kingSquare(position, position.turn) : null;
  const hill = s.activity === "game" && s.started && s.variant === "hill" ? chess.HILL : [];

  /** Column and row on the screen, from the top left. */
  const cell = (square: number) => (flipped ? [7 - (square & 7), square >> 3] : [square & 7, 7 - (square >> 3)]);
  const spot = (e: PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * SIZE - RIM, y: ((e.clientY - box.top) / box.height) * SIZE - RIM };
  };
  const squareAt = ({ x, y }: { x: number; y: number }) => {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    if (column < 0 || column > 7 || row < 0 || row > 7) return null;
    return flipped ? row * 8 + 7 - column : (7 - row) * 8 + column;
  };
  const isYours = (square: number | null) => mine && square !== null && position.board[square]?.color === position.turn;

  const handleDown = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const square = squareAt(spot(e));
    press.current = null;
    if (square === null || !mine) return;
    press.current = { square, again: s.selected === square, x: e.clientX, y: e.clientY };
    if (!isYours(square)) return;
    svg.current!.setPointerCapture(e.pointerId);
    if (s.selected !== square) {
      s.drop();
      s.pick(square);
    }
    chess.useChessStore.setState({ dragging: true, hint: null });
  };
  const handleMove = (e: PointerEvent) => {
    const at = spot(e);
    if (over !== squareAt(at)) setOver(squareAt(at));
    const from = press.current;
    if (!from || !isYours(from.square)) return;
    if (drag || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) setDrag({ square: from.square, ...at });
  };
  const handleUp = (e: PointerEvent) => {
    const from = press.current;
    press.current = null;
    setDrag(null);
    if (!from) return;
    const now = chess.useChessStore.getState();
    const square = squareAt(spot(e));
    chess.useChessStore.setState({ dragging: false });
    if (drag) {
      if (square !== null && square !== from.square) now.pick(square);
    } else if (isYours(from.square)) {
      if (from.again) now.drop();
    } else if (square === from.square && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 7) now.pick(square);
  };
  const handleCancel = () => {
    press.current = null;
    setDrag(null);
    chess.useChessStore.setState({ dragging: false });
  };

  const lit = (square: number, fill: string, opacity: number, key: string) => {
    const [x, y] = cell(square);
    return <rect key={`${key}${square}`} x={x} y={y} width={1} height={1} fill={fill} opacity={opacity} />;
  };
  const arrow = s.hint && [cell(s.hint.from), cell(s.hint.to)];
  const pointing = arrow && Math.atan2(arrow[1][1] - arrow[0][1], arrow[1][0] - arrow[0][0]);
  const far = arrow ? Math.hypot(arrow[1][1] - arrow[0][1], arrow[1][0] - arrow[0][0]) : 0;

  return (
    <svg
      ref={svg}
      role="img"
      aria-label="Chess board from above"
      data-flat-board={on}
      viewBox={`${-RIM} ${-RIM} ${SIZE} ${SIZE}`}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
      onPointerLeave={() => setOver(null)}
      className={`absolute touch-none rounded-[6px] shadow-[0_8px_30px_rgba(0,0,0,0.35)] select-none ${on ? "pointer-events-auto" : "pointer-events-none"}`}
      style={{
        left,
        top,
        width: size,
        height: size,
        cursor: drag ? "grabbing" : isYours(over) || (over !== null && targets.has(over)) ? "pointer" : "default",
        opacity: on ? 1 : 0,
        visibility: on ? "visible" : "hidden",
        // Fades in as the camera arrives above the board, and out before it leaves.
        transition: reduced ? "none" : on ? "opacity 0.35s 0.75s, visibility 0s 0.75s" : "opacity 0.2s, visibility 0s 0.2s",
      }}
    >
      <rect x={-RIM} y={-RIM} width={SIZE} height={SIZE} fill={look.frame} />
      <rect x={-0.04} y={-0.04} width={8.08} height={8.08} fill={look.inlay} />
      {SQUARES.map((q) => {
        const [x, y] = cell(q);
        return <rect key={q} x={x} y={y} width={1.004} height={1.004} fill={((q & 7) + (q >> 3)) % 2 ? look.light : look.dark} />;
      })}
      {s.looks.coordinates &&
        Array.from({ length: 8 }, (_, i) => (
          <g key={i} fill={look.inlay} fontSize={0.27} fontWeight={600} textAnchor="middle" dominantBaseline="central">
            <text x={i + 0.5} y={8.215}>
              {"abcdefgh"[flipped ? 7 - i : i]}
            </text>
            <text x={-0.215} y={i + 0.5}>
              {flipped ? i + 1 : 8 - i}
            </text>
          </g>
        ))}

      {hill.map((q) => lit(q, "#ffb13d", 0.35, "hill"))}
      {last.map((q) => lit(q, "#f5b942", 0.55, "last"))}
      {check !== null && lit(check, "#e5383b", 0.7, "check")}
      {s.selected !== null && lit(s.selected, "#ff9d1c", 0.6, "picked")}
      {s.selected !== null && over !== null && targets.has(over) && lit(over, "#ffffff", 0.35, "over")}
      {stars.map((q) => {
        const [x, y] = cell(q);
        return <path key={`star${q}`} d={STAR} transform={`translate(${x + 0.5} ${y + 0.5})`} fill="#ffc02e" stroke="#7a4a00" strokeWidth={0.03} />;
      })}

      {pieces.map((piece) => {
        if (piece.square === null) return null;
        const [x, y] = cell(piece.square);
        const held = drag?.square === piece.square ? drag : null;
        return (
          <g
            key={piece.id}
            data-piece={piece.id}
            style={{
              transform: held ? `translate(${held.x - 0.55}px, ${held.y - 0.6}px) scale(1.1)` : `translate(${x}px, ${y}px)`,
              transition: held || reduced ? "none" : "transform 0.3s cubic-bezier(0.3, 0, 0.2, 1)",
            }}
          >
            <g transform="scale(0.02222)">
              <PieceIcon kind={piece.kind} color={(finish?.[piece.color].color ?? MARBLE[piece.color]) as string} />
            </g>
          </g>
        );
      })}

      {[...targets].map(([q, capture]) => {
        const [x, y] = cell(q);
        return <circle key={`to${q}`} cx={x + 0.5} cy={y + 0.5} r={capture ? 0.43 : 0.15} fill={capture ? "none" : "#ff9d1c"} stroke={capture ? "#ff9d1c" : "#7a4a00"} strokeWidth={capture ? 0.08 : 0.02} pointerEvents="none" />;
      })}
      {arrow && pointing !== null && (
        <g transform={`translate(${arrow[0][0] + 0.5} ${arrow[0][1] + 0.5}) rotate(${(pointing * 180) / Math.PI})`} fill="#1593e6" opacity={0.85} pointerEvents="none">
          <path d={`M.2-.09H${far - 0.4}V-.26L${far - 0.02} 0 ${far - 0.4} .26V.09H.2z`} />
        </g>
      )}
      {s.cursor !== null && <rect x={cell(s.cursor)[0] + 0.04} y={cell(s.cursor)[1] + 0.04} width={0.92} height={0.92} fill="none" stroke="#2aa9f5" strokeWidth={0.07} />}
    </svg>
  );
}
