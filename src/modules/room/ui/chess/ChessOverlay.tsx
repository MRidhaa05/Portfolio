"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { chess } from "@/modules/assets";
import { CHESS_PANEL, CHESS_SHEET } from "../../lib/chessView";
import { faceBoard, setChessView, useLookedAway } from "../../model/chessLook";
import { useMenuStore } from "../../model/menu.store";
import { useRoomStore } from "../../model/room.store";
import { saoPanel } from "../menu/styles";
import { FlatBoard } from "./FlatBoard";
import { LearnTab } from "./LearnTab";
import { LooksTab } from "./LooksTab";
import { PlayTab } from "./PlayTab";
import { Promotion } from "./Promotion";
import { WatchTab } from "./WatchTab";
import { focusRing, iconButton } from "./parts";
import { useChessKeys } from "./useChessKeys";

const TABS = [
  { id: "play", label: "Play" },
  { id: "learn", label: "Learn" },
  { id: "watch", label: "Watch" },
  { id: "looks", label: "Looks" },
] as const;
const VIEWS = [
  { id: "seat", label: "3D", title: "From your chair" },
  { id: "flat", label: "2D", title: "Flat board from above" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(CHESS_SHEET);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
/** Panel along the bottom (tall phones) instead of at the side. */
const useSheet = () => useSyncExternalStore(subscribe, () => window.matchMedia(CHESS_SHEET).matches, () => false);

/** Everything on screen while you sit at the chess board. */
export function ChessOverlay() {
  const open = useRoomStore((s) => s.focusedId === "chess" && !s.entering);
  const menuOpen = useMenuStore((s) => s.phase !== "closed");
  return open && !menuOpen ? <ChessPanel /> : null;
}

function ChessPanel() {
  const sheet = useSheet();
  const leave = useRoomStore((s) => s.clearFocus);
  const activity = chess.useChessStore((s) => s.activity);
  const view = chess.useChessStore((s) => s.view);
  const away = useLookedAway((s) => s.away);
  const sound = chess.useChessStore((s) => s.sound);
  const [tab, setTab] = useState<Tab>(activity === "lesson" ? "learn" : activity === "replay" ? "watch" : "play");
  const said = useChessKeys();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Escape first lets go of a piece, then leaves the table.
      const s = chess.useChessStore.getState();
      if (e.key !== "Escape" || (s.selected === null && !s.promoting && s.cursor === null)) return;
      e.preventDefault();
      s.drop();
      chess.useChessStore.setState({ cursor: null });
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, []);

  return (
    <>
    {/* Above the quest banner: you have to choose before the game goes on. */}
    <div className="pointer-events-none absolute inset-0 z-60 text-[#4c4c52]">
      <Promotion sheet={sheet} />
    </div>
    <div className="pointer-events-none absolute inset-0 z-20 text-[#4c4c52]">
      <FlatBoard on={view === "flat"} />
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      <div className="absolute top-3 left-3 flex gap-2">
        <button type="button" onClick={leave} className={`${iconButton} px-4`}>
          ← Get up
        </button>
        <button type="button" aria-pressed={sound} onClick={() => chess.useChessStore.setState({ sound: !sound })} className={`${iconButton} px-4`}>
          {sound ? "Sound on" : "Sound off"}
        </button>
        {away && view === "seat" && (
          <button type="button" onClick={faceBoard} className={`${iconButton} px-4`}>
            Face the board
          </button>
        )}
      </div>
      <section
        aria-label="Chess"
        style={sheet ? { height: `${CHESS_PANEL.sheet * 100}%` } : { width: `min(${CHESS_PANEL.width}px, 100vw)`, top: CHESS_PANEL.margin, right: CHESS_PANEL.margin, bottom: CHESS_PANEL.margin }}
        className={`${saoPanel} pointer-events-auto absolute flex flex-col ${sheet ? "inset-x-0 bottom-0 rounded-b-none!" : "max-[899px]:w-[316px]!"}`}
      >
        <div role="tablist" aria-label="Chess" className="flex shrink-0 gap-1 border-b border-black/10 pt-2 pr-[92px] pl-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-t-[4px] py-2 text-[13.5px] font-semibold transition-colors ${focusRing} ${tab === t.id ? "bg-linear-to-b from-[#ffc964] to-[#f5a32a] text-[#3a2400]" : "text-[#5d5d64] hover:bg-black/5"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="How the board is shown" className="absolute top-1.5 right-2 flex gap-1">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} title={v.title} onClick={() => setChessView(v.id)} className={`h-9 rounded-[4px] px-2 text-[13px] font-semibold ring-1 ${focusRing} ${view === v.id ? "bg-[#ffe2ab] text-[#3a2400] ring-[#e08300]" : "bg-white/80 ring-black/10"}`}>
              {v.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="flex min-h-0 flex-1 flex-col sao-scroll overflow-y-auto overscroll-contain p-3.5 pr-1 [scrollbar-gutter:stable]">
          {tab === "play" && <PlayTab sheet={sheet} />}
          {tab === "learn" && <LearnTab />}
          {tab === "watch" && <WatchTab />}
          {tab === "looks" && <LooksTab />}
        </div>
      </section>
    </div>
    </>
  );
}
