"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { syncLiveTime } from "../model/environment.store";
import { useMenuStore } from "../model/menu.store";
import { useRoomStore } from "../model/room.store";
import { SystemMenu } from "./menu/SystemMenu";
import { BookReader } from "./bookshelf/BookReader";
import { ChessOverlay } from "./chess/ChessOverlay";
import { DeadliftHud } from "./DeadliftHud";
import { NotebookHud } from "./notebook/NotebookHud";
import { MatDesignHint } from "./prayer-mat/MatDesignHint";
import { QiblaCompass } from "./prayer-mat/QiblaCompass";
import { DumbbellHud } from "./DumbbellHud";
import { QuestTracker } from "./QuestTracker";
import { RoomHud } from "./RoomHud";
import { ScreenFade } from "./ScreenFade";
import { SystemNotices } from "./SystemNotices";
import { WardrobeOverlay } from "./WardrobeOverlay";

const RoomCanvas = dynamic(() => import("./RoomCanvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm tracking-wide text-neutral-500">Setting up the room…</div>
  ),
});

/** Entry point of the room module: 3D scene + HUD + keyboard shortcuts. */
export function RoomExperience() {
  const clearFocus = useRoomStore((s) => s.clearFocus);

  // Coming back (e.g. browser Back from the portfolio): start fresh in the overview.
  useEffect(() => {
    useRoomStore.setState({ entering: null, focusedId: null, mode: "overview", avatarReach: null });
    useMenuStore.setState({ phase: "closed", category: null, confirm: null, travel: null });
  }, []);

  // "Live" time of day follows the visitor's clock.
  useEffect(() => {
    const timer = window.setInterval(syncLiveTime, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // (An open dialog, e.g. a garment close-up, handles its own Escape first.)
      if (event.key === "Escape" && !event.defaultPrevented) clearFocus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clearFocus]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#ece7df]">
      <RoomCanvas />
      <RoomHud />
      <DeadliftHud />
      <DumbbellHud />
      <NotebookHud />
      <BookReader />
      <QiblaCompass />
      <MatDesignHint />
      <WardrobeOverlay />
      <ChessOverlay />
      <SystemMenu />
      <SystemNotices />
      <QuestTracker />
      <ScreenFade />
    </div>
  );
}
