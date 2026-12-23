"use client";

import { useCursor } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useShallow } from "zustand/react/shallow";
import { isTap } from "@/shared/three";
import type { AssetProps, HandStep } from "../../../model/types";
import { BOARD, SURFACE_Y, capturedToLocal, localToSquare, squareToLocal, type ChessPiece as Piece } from "../lib/board";
import { boardLook, pieceLook } from "../lib/looks";
import { parseSquare } from "../lib/notation";
import { inCheck, kingSquare, legalMoves, type Move } from "../lib/rules";
import { knock } from "../lib/sound";
import { HILL } from "../lib/variants";
import { isFlipped, latest, lessonStep, useChessStore, yourTurn } from "../model/chess.store";
import { useOpponent } from "../model/useOpponent";
import { ChessBoard } from "./ChessBoard";
import { ChessClock } from "./ChessClock";
import { ChessPiece, pieceObjectName, type PieceDrive } from "./ChessPiece";
import { useChessModel, type PieceTemplate } from "./useChessResources";

/** Tall enough for a king. */
const HIT_HEIGHT = 0.125;
const UP = new THREE.Vector3(0, 1, 0);
/** Room to spare above other pieces: for a carried piece's base, and for bare fingertips. */
const CLEAR = { piece: 0.012, fingers: 0.012 };

/** Distance from a point to the line between two others, seen from above. */
function offPath(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = THREE.MathUtils.clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}

/**
 * A chess set you play against the character across the board. Origin = bottom-centre of
 * the board; you sit on +Z. Your pieces move by click or drag; his by his own hand: the
 * scene is asked to pick each piece up (`onAction`), and the piece then goes wherever his
 * fingertips are. Without a scene (asset lab) his pieces glide over by themselves.
 */
export function ChessSet({ active = false, onAction }: AssetProps) {
  // (Everything but the running clock, which would redraw the set ten times a second.)
  const s = useChessStore(useShallow((all) => ({ ...all, time: null })));
  const { looks, line, selected, hand } = s;
  const root = useRef<THREE.Group>(null);
  const { templates, board } = useChessModel(looks.shape);
  const flipped = isFlipped(s);
  const { position, pieces, move } = latest(s);
  const mine = active && yourTurn(s);
  const colours = pieceLook(looks.pieces).finish;

  useEffect(() => void useChessStore.persist.rehydrate(), []);
  useOpponent(active);
  const unclocked = useRef(0);
  useFrame((_, delta) => {
    if (!active) return;
    unclocked.current += delta * 1000;
    if (unclocked.current < 100) return;
    useChessStore.getState().tick(unclocked.current);
    unclocked.current = 0;
  });
  useEffect(() => {
    if (!active) useChessStore.setState({ selected: null, promoting: null, cursor: null });
  }, [active]);

  const facing = (color: Piece["color"]) => ((color === "w") !== flipped ? Math.PI : 0);
  const spotOf = (piece: Piece) => (piece.square === null ? capturedToLocal(piece.color !== s.you, piece.taken ?? 0) : squareToLocal(piece.square, flipped));

  // --- His hand ---------------------------------------------------------------------
  /** Everything the hand has to pick up for a move, in order. */
  const handSteps = (m: Move): HandStep[] => {
    const at = root.current!;
    const turned = at.getWorldQuaternion(new THREE.Quaternion());
    const list: { piece: Piece; to: readonly [number, number, number] }[] = [];
    const on = (square: number) => pieces.find((p) => p.square === square)!;
    // A captured piece comes off the board first. Castling: the king, then the rook.
    if (m.capturedAt !== undefined) {
      const victim = on(m.capturedAt);
      const taken = pieces.filter((p) => p.square === null && p.color === victim.color).length;
      list.push({ piece: victim, to: capturedToLocal(victim.color !== s.you, taken) });
    }
    list.push({ piece: on(m.from), to: squareToLocal(m.to, flipped) });
    if (m.castle) list.push({ piece: on(m.castle.rookFrom), to: squareToLocal(m.castle.rookTo, flipped) });

    return list.map(({ piece, to }, i) => {
      const group = at.getObjectByName(pieceObjectName(piece.id))!;
      const template: PieceTemplate = templates[piece.color][piece.kind];
      const { grip } = template;
      const yaw = facing(piece.color);
      const place = new THREE.Vector3(...to);
      const offset = new THREE.Vector3(grip.x, grip.y, grip.z).applyAxisAngle(UP, yaw);
      const undo = turned.clone().invert().premultiply(new THREE.Quaternion().setFromAxisAngle(UP, -yaw));
      const inPiece = new THREE.Vector3();
      const across = (measure: (x: number, z: number) => number) => (x: number, z: number) => {
        inPiece.set(x, 0, z).applyQuaternion(undo);
        return measure(inPiece.x, inPiece.z);
      };
      const thin = grip.thin && new THREE.Vector3(grip.thin[0], 0, grip.thin[1]).applyAxisAngle(UP, yaw).applyQuaternion(turned);

      // What stands in the way: along the piece's path, and between him and either end.
      const start = group.position.clone();
      const seat = new THREE.Vector3(-0.05, 0, -0.3);
      let [tallest, near] = [0, template.height];
      for (const p of pieces) {
        if (p.id === piece.id) continue;
        // (Whatever his hand has moved by then is already in its new place.)
        const moved = list.slice(0, i).find((l) => l.piece.id === p.id);
        const spot = moved ? new THREE.Vector3(...moved.to) : at.getObjectByName(pieceObjectName(p.id))!.position;
        const { height } = templates[p.color][p.kind];
        if (offPath(spot, start, place) < 0.046) tallest = Math.max(tallest, height);
        if (Math.min(offPath(spot, seat, start), offPath(spot, seat, place)) < 0.05) near = Math.max(near, height);
      }
      const surface = at.localToWorld(new THREE.Vector3(0, SURFACE_Y, 0)).y;
      const drive = group.userData as PieceDrive;
      return {
        from: (out) => at.localToWorld(out.copy(group.position).add(offset)),
        to: (out) => at.localToWorld(out.copy(place).add(offset)),
        over: surface + (tallest ? tallest + CLEAR.piece : 0.01) + grip.y,
        above: surface + near + CLEAR.fingers,
        half: across(grip.half),
        widest: across(grip.widest),
        ...(thin ? { thin: [thin.x, thin.z] as const } : {}),
        room: (x, y, z) => {
          at.worldToLocal(inPiece.set(x, y, z));
          let least = 1;
          for (const p of pieces) {
            const other = at.getObjectByName(pieceObjectName(p.id));
            if (!other || other === group) continue;
            const { x: px, y: py, z: pz } = other.position;
            if (inPiece.y > py + templates[p.color][p.kind].height) continue;
            least = Math.min(least, Math.hypot(inPiece.x - px, inPiece.z - pz) - templates[p.color][p.kind].reach(inPiece.y - py));
          }
          return least;
        },
        taken: () => {
          drive.held = true;
        },
        hold: (point) => {
          drive.held = true;
          group.position.copy(at.worldToLocal(inPiece.copy(point))).sub(offset);
        },
        placed: () => {
          group.position.copy(place);
          if (useChessStore.getState().sound) knock(template.height > 0.07);
        },
      };
    });
  };
  const reach = useRef({ onAction, handSteps });
  useLayoutEffect(() => {
    reach.current = { onAction, handSteps };
  });

  const canReach = !!onAction;
  useEffect(() => {
    if (!hand) return;
    const { play } = useChessStore.getState();
    const ask = reach.current.onAction;
    // Nobody at the table: the piece finds its own way.
    if (!canReach || !ask || !root.current) return play(hand);
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      play(hand);
    };
    // If he isn't there yet (still loading), don't keep you waiting.
    const patience = window.setTimeout(done, 2500);
    ask({ type: "move", steps: reach.current.handSteps(hand), begun: () => window.clearTimeout(patience), done });
    return () => {
      window.clearTimeout(patience);
      if (finished) return;
      finished = true;
      ask({ type: "letGo" });
    };
  }, [hand, canReach]);

  // The game has caught up with his hand (or the move was called off): pieces are on their own again.
  useLayoutEffect(() => {
    if (hand) return;
    root.current?.traverse((node) => {
      if ((node.userData as PieceDrive).held) node.userData.held = false;
    });
  }, [hand, line]);

  // The knock of your own piece landing.
  const heard = useRef(line);
  useEffect(() => {
    const before = heard.current;
    heard.current = line;
    if (!active || !move || line.length <= before.length || move.color !== s.you || !s.sound) return;
    const timer = window.setTimeout(() => knock(move.kind !== "p"), 260);
    return () => window.clearTimeout(timer);
  }, [active, line, move, s.you, s.sound]);

  const targets = new Map<number, boolean>();
  if (selected !== null) for (const m of legalMoves(position)) if (m.from === selected) targets.set(m.to, m.captured !== undefined);

  // --- Your hand --------------------------------------------------------------------
  const getThree = useThree((three) => three.get);
  const [over, setOver] = useState<number | null>(null);
  useCursor(mine && over !== null && (position.board[over]?.color === position.turn || (selected !== null && targets.has(over))));

  const movable = new Set(mine ? legalMoves(position).map((m) => m.from) : []);
  /** When the selected piece was picked, so a double tap doesn't move it. */
  const pickedAt = useRef(0);
  /** Everything along the line of sight, nearest first: the pieces it really touches, then the board behind. */
  const sight = (event: ThreeEvent<PointerEvent | MouseEvent>): number[] => {
    const at = root.current!;
    const eye = at.worldToLocal(event.ray.origin.clone());
    const dir = at.worldToLocal(event.ray.origin.clone().add(event.ray.direction)).sub(eye);
    if (dir.y > -1e-4) return [];
    const touched: { square: number; t: number }[] = [];
    for (const piece of pieces) {
      if (piece.square === null) continue;
      const [x, y, z] = squareToLocal(piece.square, flipped);
      const { height, reach: radiusAt } = templates[piece.color][piece.kind];
      for (let h = height; h > 0; h -= 0.003) {
        const t = (y + h - eye.y) / dir.y;
        if (Math.hypot(eye.x + dir.x * t - x, eye.z + dir.z * t - z) > radiusAt(h) + 0.0015) continue;
        touched.push({ square: piece.square, t });
        break;
      }
    }
    touched.sort((a, b) => a.t - b.t);
    const t = (SURFACE_Y - eye.y) / dir.y;
    const behind = localToSquare(eye.x + dir.x * t, eye.z + dir.z * t, flipped);
    return [...touched.map((p) => p.square), ...(behind === null ? [] : [behind])];
  };
  /** The square you mean. */
  const pointed = (event: ThreeEvent<PointerEvent | MouseEvent>) => {
    const line = sight(event);
    // Your own king often stands in front of the pawn you mean: what can move, or be moved to, comes first.
    return line.find((square) => targets.has(square) || movable.has(square)) ?? line[0] ?? null;
  };
  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    if (mine) setOver(pointed(event));
  };
  const handleDown = (event: ThreeEvent<PointerEvent>) => {
    if (!mine) return;
    const piece = pieces.find((p) => p.square !== null && p.square === pointed(event));
    if (piece?.color !== position.turn) return;
    event.stopPropagation();
    press(piece, event);
  };
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!mine || !isTap(event)) return; // let the click bubble up to the scene
    event.stopPropagation();
    const square = pointed(event);
    // (Your own pieces are picked up on press.)
    if (square !== null && position.board[square]?.color !== position.turn) s.pick(square);
  };
  const press = (piece: Piece, event: ThreeEvent<PointerEvent>) => {
    const store = useChessStore.getState();
    const again = store.selected === piece.square;
    // The picked piece can stand in front of the very square it should go to.
    const beyond = again && performance.now() - pickedAt.current > 450 ? sight(event).find((square) => targets.has(square)) : undefined;
    if (!again) {
      store.drop();
      store.pick(piece.square!);
      pickedAt.current = performance.now();
    }
    useChessStore.setState({ dragging: true, hint: null });
    const at = root.current!;
    const drive = at.getObjectByName(pieceObjectName(piece.id))!.userData as PieceDrive;
    const surface = new THREE.Plane(UP, -at.localToWorld(new THREE.Vector3(0, SURFACE_Y + 0.02, 0)).y);
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const from = { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY };
    const { gl, camera } = getThree();
    const move = (e: PointerEvent) => {
      if (!drive.drag && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 7) return;
      const { left, top, width, height } = gl.domElement.getBoundingClientRect();
      ray.setFromCamera(pointer.set(((e.clientX - left) / width) * 2 - 1, 1 - ((e.clientY - top) / height) * 2), camera);
      const hit = ray.ray.intersectPlane(surface, new THREE.Vector3());
      if (hit) drive.drag = at.worldToLocal(hit);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      useChessStore.setState({ dragging: false });
      const { drag } = drive;
      drive.drag = null;
      const now = useChessStore.getState();
      if (drag) {
        const square = localToSquare(drag.x, drag.z, flipped);
        if (square !== null && square !== piece.square) now.pick(square);
      } else if (beyond !== undefined) now.pick(beyond);
      else if (again) now.drop();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // --- What's lit up ----------------------------------------------------------------
  const step = lessonStep(s);
  const stars = (step?.stars ?? []).filter((name) => !s.lesson?.stars.includes(name)).map(parseSquare);

  return (
    <group ref={root}>
      <ChessBoard
        look={boardLook(looks.board)}
        model={board}
        coordinates={looks.coordinates}
        flipped={flipped}
        live={mine}
        selected={selected}
        targets={[...targets].map(([square, capture]) => ({ square, capture }))}
        last={move && s.activity !== "lesson" ? [move.from, move.to] : []}
        check={inCheck(position) ? kingSquare(position, position.turn) : null}
        hint={s.hint ? [s.hint.from, s.hint.to] : []}
        stars={stars}
        hill={s.activity === "game" && s.started && s.variant === "hill" ? HILL : []}
        cursor={active ? s.cursor : null}
        hovered={over}
      />
      {pieces.map((piece) => (
        <ChessPiece
          key={piece.id}
          piece={piece}
          template={templates[piece.color][piece.kind]}
          finish={colours?.[piece.color] ?? null}
          target={spotOf(piece)}
          yaw={facing(piece.color)}
          hovered={mine && piece.square !== null && piece.square === over && piece.color === position.turn}
          selected={selected !== null && piece.square === selected}
        />
      ))}
      {/* One box over the whole board takes the mouse; what you point at is worked out from the pieces' real outlines. */}
      <mesh position-y={HIT_HEIGHT / 2} userData={{ noCollide: true }} onPointerDown={handleDown} onClick={handleClick} onPointerMove={handleMove} onPointerLeave={() => setOver(null)}>
        <boxGeometry args={[BOARD, HIT_HEIGHT, BOARD]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <ChessClock position={[-0.347, 0, 0.03]} rotation-y={0.75} />
    </group>
  );
}
