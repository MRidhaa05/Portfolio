"use client";

import { Html } from "@react-three/drei";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { AssetProps } from "../../../model/types";
import { BOARD, FRAME, SURFACE_Y, capturedToLocal, squareToLocal } from "../lib/board";
import type { GameState } from "../lib/rules";
import { CHESS_THEMES, themeById, type ChessThemeId } from "../lib/themes";
import { useChessGame } from "../lib/useChessGame";
import { ChessBoard } from "./ChessBoard";
import { ChessPiece, pieceObjectName, type PieceCarry } from "./ChessPiece";
import { useChessModel } from "./useChessResources";

/**
 * A playable chess set. Origin = bottom-centre of the board; white sits on +Z.
 * While `active`, visitors click a piece then a square to move it.
 */
const HAND = { reachTime: 0.55, carryTime: 0.75, releaseTime: 0.6 };
const PROMOTIONS = [["q", "Queen"], ["r", "Rook"], ["b", "Bishop"], ["n", "Knight"]] as const;

/** One line for the player: whose move, check, or how the game ended. */
function statusText(state: GameState, turn: "w" | "b") {
  const side = (c: "w" | "b") => (c === "w" ? "White" : "Black");
  switch (state.status) {
    case "checkmate":
      return `Checkmate — ${side(state.winner)} wins`;
    case "stalemate":
      return "Stalemate — it's a draw";
    case "draw":
      return `Draw — ${state.reason}`;
    default:
      return `${side(turn)} to move${state.check ? " · Check!" : ""}`;
  }
}
const box = new THREE.Box3();

/** Keeps a piece still until `until` (seconds, performance clock). Returns the piece. */
function holdPiece(root: THREE.Object3D, id: string | null, until: number) {
  const piece = id ? root.getObjectByName(pieceObjectName(id)) : undefined;
  if (piece) {
    piece.userData.holdUntil = until;
    piece.userData.restY = SURFACE_Y;
  }
  return piece;
}

/** Hands a piece to the carry animation (see ChessPiece), starting when the hand has it. */
function carryPiece(piece: THREE.Object3D, start: number, duration: number) {
  const carry: PieceCarry = { start, duration, from: piece.position.clone().setY(SURFACE_Y) };
  piece.userData.carry = carry;
}

export function ChessSet({ active = false, onAction }: AssetProps) {
  const { pieces, selectedId, moves, lastMove, select, deselect, moveTo, reset, promote, promoting, targets, checkSquare, state, turn } = useChessGame();
  const root = useRef<THREE.Group>(null);
  const { templates } = useChessModel();
  const [themeId, setThemeId] = useState<ChessThemeId>("classic");
  const theme = themeById(themeId);

  useEffect(() => {
    if (!active) deselect();
  }, [active, deselect]);

  // After each move, ask whoever is playing (your avatar) to pick the piece up and
  // carry it. The pieces hold still until the hand arrives. Layout effect, so they
  // are held before the next frame is drawn.
  useLayoutEffect(() => {
    if (!onAction || !lastMove || !root.current) return;
    const start = performance.now() / 1000;
    const moved = holdPiece(root.current, lastMove.moved, start + HAND.reachTime);
    if (!moved) return;
    carryPiece(moved, start + HAND.reachTime, HAND.carryTime);
    // A captured piece stays put until the hand is almost over it.
    holdPiece(root.current, lastMove.captured, start + HAND.reachTime + HAND.carryTime * 0.6);
    // Pinch it near the top (the neck of the piece).
    const height = box.setFromObject(moved).max.y - box.min.y;
    onAction({ type: "grab", object: moved, gripHeight: height * 0.72, start, ...HAND });
    // Only react to new moves, not to a new callback identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves, lastMove]);

  const selectedSquare = pieces.find((p) => p.id === selectedId)?.square ?? null;

  return (
    <group ref={root}>
      <ChessBoard active={active} selectedSquare={selectedSquare} targets={targets} checkSquare={checkSquare} onSquareClick={moveTo} finish={theme.board} />

      {pieces.map((piece) => (
        <ChessPiece
          key={piece.id}
          piece={piece}
          template={templates[piece.side][piece.type]}
          finish={theme.pieces?.[piece.side] ?? null}
          target={piece.square ? squareToLocal(piece.square) : capturedToLocal(piece.side, piece.capturedIndex ?? 0)}
          active={active}
          selected={piece.id === selectedId}
          onSelect={select}
        />
      ))}

      {active && (
        <Html position={[0, SURFACE_Y, BOARD / 2 + FRAME + 0.035]} center zIndexRange={[20, 0]}>
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex gap-1 rounded-full bg-white/90 p-1 shadow ring-1 ring-black/10" role="radiogroup" aria-label="Chess set">
              {CHESS_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={t.id === themeId}
                  onClick={() => setThemeId(t.id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${t.id === themeId ? "bg-neutral-900 text-white" : "text-neutral-900 hover:bg-neutral-100"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <p className="rounded-full bg-neutral-900/85 px-3 py-1 text-xs font-medium whitespace-nowrap text-white shadow">{statusText(state, turn)}</p>
            {promoting && (
              <div className="flex gap-1 rounded-full bg-white/95 p-1 shadow ring-1 ring-black/10">
                {PROMOTIONS.map(([kind, label]) => (
                  <button key={kind} type="button" onClick={() => promote(kind)} className="rounded-full px-2.5 py-1 text-xs font-medium text-neutral-900 hover:bg-neutral-100">
                    {label}
                  </button>
                ))}
              </div>
            )}
            {moves > 0 && (
              <button
                type="button"
                onClick={reset}
                className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium whitespace-nowrap text-neutral-900 shadow ring-1 ring-black/10 hover:bg-white"
              >
                {state.status === "playing" ? "Reset board" : "New game"}
              </button>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}
