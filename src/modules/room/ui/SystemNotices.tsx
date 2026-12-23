"use client";

import { useEffect } from "react";
import { usePlayerStore } from "@/modules/player";
import { useMenuStore } from "../model/menu.store";
import { useNoticeStore, type Notice } from "../model/notice.store";
import { useRoomStore } from "../model/room.store";
import { menuSound } from "./menu/actions";
import { MenuIcon } from "./menu/MenuIcon";
import { sysHeading, sysWindow } from "./menu/styles";

/** Seconds on screen; shorter while others are waiting. */
const SHOW = { alone: 5, queued: 2.4 } as const;

/** What to do about it (shown while the menu is closed). */
const NEXT: Record<Notice["kind"], string> = {
  quest: "Press M and open Quests to accept it",
  level: "Press M and open Status to spend them",
  title: "Press M and open Status to wear it",
  daily: "Press M and open Quests",
};

/**
 * Blue system windows that pop up by themselves at the top of the screen (quest
 * complete, level up, new title…), one at a time. While the menu is open they move to
 * the corner, clear of its windows. They never take the mouse.
 */
export function SystemNotices() {
  const notice = useNoticeStore((s) => s.queue[0]);
  const queued = useNoticeStore((s) => s.queue.length > 1);
  const next = useNoticeStore((s) => s.next);
  const mode = useRoomStore((s) => s.mode);
  const locked = usePlayerStore((s) => s.locked);
  const menuOpen = useMenuStore((s) => s.phase !== "closed");
  // Not while you wake up, or over the controls shown before you start walking.
  const hold = mode === "waking" || (mode === "firstPerson" && !locked && !menuOpen);
  const id = notice?.id;
  const kind = notice?.kind;

  useEffect(() => {
    if (kind && !hold) menuSound(kind === "level" ? "levelup" : "quest");
  }, [id, kind, hold]);
  useEffect(() => {
    if (id === undefined || hold) return;
    const timer = window.setTimeout(next, (queued ? SHOW.queued : SHOW.alone) * 1000);
    return () => window.clearTimeout(timer);
  }, [id, queued, hold, next]);

  return (
    <div aria-live="polite" className={`pointer-events-none absolute z-50 flex ${menuOpen ? "right-4 bottom-5 left-4 justify-end" : "inset-x-0 top-6 justify-center px-4"}`}>
      {notice && !hold && <NoticeWindow key={notice.id} notice={notice} menuOpen={menuOpen} />}
    </div>
  );
}

function NoticeWindow({ notice, menuOpen }: { notice: Notice; menuOpen: boolean }) {
  return (
    <div className={`${sysWindow} sys-open ${menuOpen ? "max-w-[270px] px-4" : "max-w-[340px] px-6"} w-full pt-4 pb-4 text-center`}>
      <p className={sysHeading}>
        <MenuIcon name="quest" className="h-4 w-4" /> {notice.heading}
      </p>
      <p className={`mt-3 font-semibold text-white [text-shadow:0_0_12px_rgba(130,215,255,0.7)] ${notice.kind === "level" ? "text-[20px]" : "text-[16px]"}`}>{notice.text}</p>
      {notice.lines && (
        <ul className="mt-1.5 space-y-0.5 text-[12px] text-[#bfe6ff]">
          {notice.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {!menuOpen && <p className="mt-2 text-[11px] text-[#ffd58a]">{NEXT[notice.kind]}</p>}
    </div>
  );
}
