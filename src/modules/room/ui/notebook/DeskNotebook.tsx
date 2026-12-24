"use client";

import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { DESK, leafCurve, Notebook, NOTEBOOK, RISE, type NotebookState } from "@/modules/assets";
import { isTap, useDisposable, useHoverCursor, useReducedMotion } from "@/shared/three";
import { roomLayout } from "../../config/layout";
import { NOTEBOOK_DESK, NOTEBOOK_PLACE, NOTEBOOK_TIME } from "../../config/notebook";
import { NOTEBOOK_TITLE } from "../../content/notebook";
import { blend, carried, CARRIED, copyPose, cradle, goingHome, newHandPose, onEdge, toWrist, TURN, type HandPose } from "../../lib/notebookHands";
import { createCoverTexture } from "../../lib/paintNotebook";
import { CREDITS_LINK } from "../../lib/notebookPages";
import { stationOf } from "../../lib/station";
import { useNotebookStore } from "../../model/notebook.store";
import { notebookFocus, notebookGaze, notebookHands } from "../../model/notebookPose";
import { useRoomStore } from "../../model/room.store";
import { useNotebookPages, usePageTextures } from "./useNotebookPages";

const desk = roomLayout.find((i) => i.id === NOTEBOOK_DESK);
const { clamp, lerp } = THREE.MathUtils;
const smooth = (t: number) => t * t * (3 - 2 * t);

const { desk: LIES, read: READ, lift: LIFT } = NOTEBOOK_PLACE;
const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, LIES.turn));
const reading = new THREE.Quaternion().setFromEuler(new THREE.Euler(-READ.lean, READ.turn, 0, "YXZ"));
/** Through his own eyes it's straight in front of you. */
const readingStraight = new THREE.Quaternion().setFromEuler(new THREE.Euler(-READ.lean, 0, 0));

/** Hands at rest on the keyboard and mouse: fingers forward and a little down, palms down (desk faces +Z). */
const RESTING = { fingers: new THREE.Vector3(0, -0.28, -0.96), palm: new THREE.Vector3(0, -0.96, 0.28) };

const SIDES = ["left", "right"] as const;
type Side = (typeof SIDES)[number];

/** One hand: holding the book, taking a page over, or on its way back from that. */
interface Hand {
  doing: "hold" | "turn" | "return";
  t: number;
  pose: HandPose;
  from: HandPose;
}
const newHand = (): Hand => ({ doing: "hold", t: 0, pose: newHandPose(), from: newHandPose() });

const offset = new THREE.Vector3();
const wrist = new THREE.Vector3();
const fingers = new THREE.Vector3();
const palm = new THREE.Vector3();
const q = new THREE.Quaternion();
const home = newHandPose();
const edge = newHandPose();

/**
 * The notebook on the desk. Open it and it floats over to your avatar, who takes it in both
 * hands, opens the cover and turns the pages: his right hand takes them forwards, his left
 * hand back. This moves the book and says where the hands go; the avatar's arms follow.
 */
export function DeskNotebook() {
  const atDesk = useRoomStore((s) => s.focusedId === NOTEBOOK_DESK && s.entering === null);
  const free = useRoomStore((s) => s.focusedId === null && s.mode === "overview");
  const phase = useNotebookStore((s) => s.phase);
  const cover = useDisposable(() => createCoverTexture(NOTEBOOK_TITLE));
  const pageAt = usePageTextures(cover);
  const pages = useNotebookPages();
  const reduced = useReducedMotion();
  const rest = useMemo(() => stationOf(NOTEBOOK_DESK)?.hands ?? null, []);

  const book = useRef<THREE.Group>(null);
  const state = useRef<NotebookState>({ open: 0, turn: null, done: 0, faces: { left: cover, right: cover, front: cover, back: cover } });
  const motion = useRef({ float: 0, grip: 0, open: 0, hands: { left: newHand(), right: newHand() }, gaze: new THREE.Vector3(), centre: new THREE.Vector3() });

  const clickable = (atDesk || free) && (phase === "desk" || phase === "reading");
  const { hovered, handlers } = useHoverCursor(clickable);

  // Leaving the desk puts it back.
  useEffect(() => {
    if (!atDesk) useNotebookStore.getState().close();
  }, [atDesk]);
  // Leaving the room: it's back on the desk next time.
  useEffect(
    () => () => {
      useNotebookStore.setState({ phase: "desk", turning: null, spread: 0, closeNext: false });
      notebookGaze.current = notebookFocus.current = null;
    },
    [],
  );

  useFrame(({ clock }, delta) => {
    const group = book.current;
    if (!group) return;
    const store = useNotebookStore.getState();
    const m = motion.current;
    const s = state.current;
    const dt = Math.min(delta, 0.05) * (reduced ? 3 : 1);
    const step = (seconds: number) => dt / seconds;

    // --- Pages and cover: which hand does it, and how far along it is -------------------
    const { spread, spreads, turning } = store;
    const opening = store.phase === "coming" && m.float === 1 && m.grip === 1;
    const closing = store.phase === "leaving" && !turning && m.open > 0;
    const job = turning ?? (opening ? 1 : closing ? -1 : null);
    const worker = job ? m.hands[job === 1 ? "right" : "left"] : null;
    if (worker) {
      if (worker.doing !== "turn") {
        worker.doing = "turn";
        worker.t = 0;
        copyPose(worker.from, worker.pose);
      }
      worker.t = Math.min(CARRIED, worker.t + step(turning ? NOTEBOOK_TIME.page : NOTEBOOK_TIME.cover));
    }
    const along = worker ? carried(worker.t) : 0;
    const t = job === -1 ? 1 - along : along;

    if (opening || closing) m.open = smooth(t);
    s.open = m.open;
    const low = turning ? Math.min(spread, spread + turning) : spread;
    s.turn = turning ? t : null;
    s.done = (low + (turning ? smooth(t) : 0) + 0.3) / spreads;
    if (store.phase !== "desk") {
      s.faces.left = pageAt(low * 2);
      s.faces.right = pageAt(low * 2 + (turning ? 3 : 1));
      s.faces.front = pageAt(low * 2 + 1);
      s.faces.back = pageAt(low * 2 + 2);
    }

    // --- Floating over and back --------------------------------------------------------
    const away = store.phase === "coming" || store.phase === "reading" || m.open > 0;
    m.float = clamp(m.float + step(NOTEBOOK_TIME.float) * (away ? 1 : -1), 0, 1);
    const holding = away && m.float >= NOTEBOOK_TIME.handsFrom;
    m.grip = clamp(m.grip + step(NOTEBOOK_TIME.hands) * (holding ? 1 : -1), 0, 1);
    const f = smooth(m.float);
    const rise = Math.sin(Math.PI * Math.min(1, m.float * 1.05)) * LIFT * (1 - f * 0.6);
    group.position.set(lerp(LIES.position[0], READ.position[0], f), lerp(LIES.position[1], READ.position[1], f) + rise, lerp(LIES.position[2], READ.position[2], f));
    group.position.y += Math.sin(clock.elapsedTime * 1.6) * 0.0025 * f;
    group.quaternion.slerpQuaternions(lying, useRoomStore.getState().focusView === "firstPerson" ? readingStraight : reading, smooth(clamp((m.float - 0.1) / 0.8, 0, 1)));
    // Closed, there's only the right-hand half: keep the middle of what you see in place.
    group.position.add(offset.set((-NOTEBOOK.width / 2) * (1 - m.open), 0, 0).applyQuaternion(group.quaternion));
    group.updateWorldMatrix(true, false);

    // --- Hands ---------------------------------------------------------------------------
    const seated = useRoomStore.getState().focusedId === NOTEBOOK_DESK;
    const curve = turning ? leafCurve(t, s.done) : null;
    for (const side of SIDES) {
      const hand = m.hands[side];
      const sign = side === "right" ? 1 : -1;
      cradle(home, m.open, sign);
      if (hand.doing === "turn" && hand === worker) {
        // The edge he's taking over, seen from this hand's side (mirrored for the left).
        const [ex, z, ea] = curve ? curve[curve.length - 1] : coverEdge(m.open);
        const [x, angle] = sign === 1 ? [ex, ea] : [-ex, Math.PI - ea];
        const reached = clamp(hand.t / TURN.reach, 0, 1);
        onEdge(edge, x, z, angle);
        blend(hand.pose, hand.from, edge, smooth(reached));
        hand.pose.tip.x += Math.sin(Math.PI * reached) * 0.035; // round the edge, not through it
      } else if (hand.doing === "return") {
        hand.t += step(NOTEBOOK_TIME.page * (1 - CARRIED) * 1.6);
        goingHome(hand.pose, Math.min(1, hand.t), home, edge);
        if (hand.t >= 1) hand.doing = "hold";
      } else copyPose(hand.pose, home);

      if (!seated || !rest) continue;
      toWrist(hand.pose, sign === -1, wrist, fingers, palm);
      group.localToWorld(wrist);
      group.getWorldQuaternion(q);
      const k = smooth(m.grip);
      writeHand(side, offset.set(...((rest[side] ?? [0, 0, 0]) as [number, number, number])).lerp(wrist, k), fingers.applyQuaternion(q), palm.applyQuaternion(q), k);
    }

    // --- Where he looks ------------------------------------------------------------------
    group.localToWorld(m.centre.set(0, 0, 0.01));
    if (curve) {
      const [x, z] = curve[curve.length - 1];
      group.localToWorld(offset.set(x * 0.6, 0, z * 0.6));
    } else offset.copy(m.centre);
    m.gaze.lerp(offset, m.gaze.lengthSq() ? 1 - Math.exp(-8 * dt) : 1);
    const holds = seated && store.phase !== "desk";
    notebookGaze.current = holds ? m.gaze : null;
    notebookFocus.current = holds && away && m.float > 0.35 ? m.centre : null;

    // --- Changed your mind while it was on its way
    if (store.closeNext && ((store.phase === "coming" && !opening) || store.phase === "reading")) useNotebookStore.setState({ phase: "leaving", closeNext: false });

    // --- What's finished -----------------------------------------------------------------
    if (worker && worker.t >= CARRIED) {
      worker.doing = "return";
      worker.t = 0;
      if (turning) useNotebookStore.setState({ spread: spread + turning, turning: null });
      else if (opening) useNotebookStore.setState({ phase: "reading" });
      else m.open = 0;
    }
    if (store.phase === "leaving" && m.float === 0 && m.grip === 0) {
      s.faces = { left: cover, right: cover, front: cover, back: cover };
      useNotebookStore.setState({ phase: "desk", spread: 0 });
    }
  });

  const click = (event: ThreeEvent<MouseEvent>) => {
    if (!clickable || !isTap(event) || !book.current) return;
    event.stopPropagation();
    const store = useNotebookStore.getState();
    if (phase === "reading") {
      const { x, y } = book.current.worldToLocal(event.point.clone());
      const page = pages[store.spread * 2 + (x > 0 ? 1 : 0)];
      const down = 0.5 - y / NOTEBOOK.page.length;
      if (page?.kind === "credits" && !store.turning && down > CREDITS_LINK.from && down < CREDITS_LINK.to) window.open(page.href, "_blank", "noopener");
      else store.turn(x > 0 ? 1 : -1);
    } else {
      if (free) useRoomStore.getState().focus(NOTEBOOK_DESK);
      store.open();
    }
  };

  if (!desk) return null;
  return (
    <group position={desk.position} rotation={desk.rotation ?? [0, 0, 0]}>
      <group ref={book} position={LIES.position} quaternion={lying} onClick={click} {...handlers}>
        <Notebook state={state} cover={cover} />
      </group>
      {phase !== "desk" && (
        // Behind the book: a click just beside a page shouldn't open the monitor.
        <mesh position={[READ.position[0], DESK.height + 0.5, 0]} onClick={(e) => e.stopPropagation()}>
          <planeGeometry args={[2.4, 1.6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
      {hovered && phase === "desk" && (
        <Html position={[LIES.position[0], LIES.position[1] + 0.09, LIES.position[2]]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div className="rounded-xl bg-neutral-900/85 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-lg">Notebook: things to do · click to read</div>
        </Html>
      )}
    </group>
  );
}

/** The free edge of the cover: x, z and angle (0 = closed over the right half, π = open). */
function coverEdge(open: number): [number, number, number] {
  const angle = lerp(0, Math.PI - RISE, open);
  return [Math.cos(angle) * NOTEBOOK.width, NOTEBOOK.pages * (1 - open) + Math.sin(angle) * NOTEBOOK.width, angle];
}

/** Hands one hand over to the avatar, eased from its place on the keyboard or mouse by `k`. */
function writeHand(side: Side, at: THREE.Vector3, point: THREE.Vector3, face: THREE.Vector3, k: number) {
  at.toArray(notebookHands[side]);
  const aim = notebookHands.aims[side];
  point.lerp(RESTING.fingers, 1 - k).normalize().toArray(aim.fingers);
  face.lerp(RESTING.palm, 1 - k).normalize().toArray(aim.palm);
}
