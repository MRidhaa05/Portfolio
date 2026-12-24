"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { menuColours, themeOf, useMusicStore } from "@/modules/music";
import { useReducedMotion } from "@/shared/three";
import { useMenuStore, type MenuCategory, type MenuConfirm } from "../../model/menu.store";
import { QUESTS } from "../../content/quests";
import { isClaimable } from "../../lib/progress";
import { useProgressStore } from "../../model/progress.store";
import { useRoomStore } from "../../model/room.store";
import { useShelfStore } from "../../model/shelf.store";
import { closeSystemMenu, logOut, menuSound } from "./actions";
import { CharacterStage } from "./CharacterStage";
import { EquipmentPanel } from "./EquipmentPanel";
import { MenuIcon } from "./MenuIcon";
import { QuestPanel } from "./QuestPanel";
import { StatsPanel } from "./StatsPanel";
import { StatusPanel } from "./StatusPanel";
import { saoBadge, saoPanel, saoRound, saoRoundActive, saoRow, saoRowActive } from "./styles";
import { CATEGORIES, useMenuEntries, type MenuEntry } from "./useMenuEntries";
import { useMenuShortcuts } from "./useMenuShortcuts";

/**
 * The floating system menu: a column of round buttons that drops in with a chime,
 * a window that slides out beside the selected one, and your character on the left. Open it with M, a two-finger swipe down, or right-drag down.
 */
export function SystemMenu() {
  const phase = useMenuStore((s) => s.phase);
  const mode = useRoomStore((s) => s.mode);
  const entering = useRoomStore((s) => s.entering);
  const reading = useShelfStore((s) => s.openId !== null);
  useMenuShortcuts(mode !== "waking" && !entering && !reading);

  return (
    <>
      {phase !== "closed" && <MenuOverlay closing={phase === "closing"} />}
      <CharacterStage />
      <MenuTravel />
    </>
  );
}

function MenuOverlay({ closing }: { closing: boolean }) {
  const category = useMenuStore((s) => s.category);
  const confirm = useMenuStore((s) => s.confirm);
  const select = useMenuStore((s) => s.select);
  const entries = useMenuEntries(category);
  // While music plays, the menu wears its colours.
  const accent = useMusicStore((s) => (s.playing ? themeOf(s).accent : null));
  const colours = accent ? (menuColours(accent) as CSSProperties) : undefined;
  const [hovered, setHovered] = useState<string | null>(null);
  const column = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const rewards = useProgressStore((s) => QUESTS.filter((q) => isClaimable(s, q)).length);
  const points = useProgressStore((s) => s.points);
  const badge: Partial<Record<MenuCategory, number>> = { quests: rewards, status: points };
  const categoryIndex = CATEGORIES.findIndex((c) => c.id === category);
  const current = CATEGORIES[categoryIndex];

  // Keyboard users start on the first button.
  useEffect(() => {
    column.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, []);

  const choose = (id: MenuCategory) => {
    menuSound(id === category ? "back" : "select");
    setHovered(null);
    select(id === category ? null : id);
  };

  const pick = (entry: MenuEntry) => {
    menuSound("select");
    entry.onSelect();
    // A new list starts at its top.
    if (entry.opens) requestAnimationFrame(() => focusIn(list.current, "first"));
  };

  const focusIn = (container: HTMLElement | null, index: number | "first") => {
    const buttons = [...(container?.querySelectorAll<HTMLButtonElement>("button[data-row]") ?? [])];
    if (!buttons.length) return;
    const i = index === "first" ? 0 : (index + buttons.length) % buttons.length;
    buttons[i].focus();
  };

  // ↑ ↓ move, → opens / enters the sub-menu, ← goes back.
  const onColumnKey = (event: ReactKeyboardEvent) => {
    const buttons = [...(column.current?.querySelectorAll<HTMLButtonElement>("button[data-row]") ?? [])];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusIn(column.current, i + (event.key === "ArrowDown" ? 1 : -1));
      menuSound("hover");
    } else if (event.key === "ArrowRight" && i >= 0) {
      event.preventDefault();
      if (CATEGORIES[i].id !== category) choose(CATEGORIES[i].id);
      requestAnimationFrame(() => focusIn(list.current, "first"));
    }
  };
  const onListKey = (event: ReactKeyboardEvent) => {
    const buttons = [...(list.current?.querySelectorAll<HTMLButtonElement>("button[data-row]") ?? [])];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusIn(list.current, i + (event.key === "ArrowDown" ? 1 : -1));
      menuSound("hover");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusIn(column.current, Math.max(0, categoryIndex));
    }
  };

  const hint =
    entries.find((e) => e.id === hovered)?.hint ?? entries.find((e) => e.active)?.hint ?? current?.hint ?? "";

  return (
    <div
      role="dialog"
      aria-label="System menu"
      style={colours}
      className={`absolute inset-0 z-30 transition-opacity duration-150 ${closing ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      {/* Click anywhere else to close */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_45%_50%,rgba(10,10,20,0)_25%,rgba(10,10,20,0.32)_100%)]"
        onClick={() => closeSystemMenu()}
      />

      <div className="absolute top-1/2 left-4 -translate-y-1/2 sm:left-[44%]">
        {/* Player card */}
        <div className="absolute top-1/2 right-full mr-7 hidden -translate-y-1/2 lg:block">
          <StatusPanel />
        </div>

        {/* Opening ping */}
        <span aria-hidden className="sao-ping pointer-events-none absolute top-1/2 left-[27px] h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80 shadow-[0_0_24px_rgba(255,255,255,0.8)]" />

        {/* Main column */}
        <div ref={column} onKeyDown={onColumnKey} className="relative flex flex-col gap-[clamp(3px,1.2vh,10px)]" role="menu" aria-label="Main menu">
          {CATEGORIES.map((c, i) => {
            const active = c.id === category;
            return (
              <div key={c.id} className="sao-drop relative" style={{ animationDelay: `${i * 45}ms` }}>
                <button
                  type="button"
                  data-row
                  role="menuitem"
                  aria-label={badge[c.id] ? `${c.label} (${badge[c.id]} waiting)` : c.label}
                  aria-expanded={active}
                  title={c.label}
                  className={`${saoRound} ${active ? saoRoundActive : ""}`}
                  onClick={() => choose(c.id)}
                  onMouseEnter={() => menuSound("hover")}
                >
                  <MenuIcon name={c.icon} className="h-6 w-6" strokeWidth={1.8} />
                  {!!badge[c.id] && <span className={saoBadge}>{badge[c.id]}</span>}
                </button>
                {active && (
                  <span aria-hidden className="absolute top-1/2 left-full ml-2 h-0 w-0 -translate-y-1/2 border-y-[7px] border-l-[9px] border-y-transparent border-l-[var(--menu-strong,#f29100)] drop-shadow-[0_0_4px_var(--menu-light,rgba(255,160,30,0.8))]" />
                )}
                {!category && (
                  <span className="sao-slide-right pointer-events-none absolute top-1/2 left-full ml-4 -translate-y-1/2 rounded-[3px] bg-white/85 px-2.5 py-1 text-[11px] font-semibold tracking-[0.18em] whitespace-nowrap text-[#6a6a70] uppercase shadow-[0_1px_4px_rgba(0,0,0,0.2)]" style={{ animationDelay: `${120 + i * 45}ms` }}>
                    {c.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* The selected window, level with the middle of the column */}
        {current && (
          <div className="absolute top-1/2 left-full ml-7 -translate-y-1/2">
            <div key={current.id} ref={list} onKeyDown={onListKey} className="sao-slide-right w-[min(372px,calc(100vw-112px))]">
              {category === "quests" ? (
                <QuestPanel />
              ) : (
                <div className={`${saoPanel} flex max-h-[min(620px,calc(100dvh-48px))] flex-col p-2`} onMouseLeave={() => setHovered(null)}>
                  <div className="flex items-center gap-2 px-1.5 pt-1 pb-2">
                    <span className="h-px flex-1 bg-black/10" />
                    <h3 className="text-[13px] font-semibold tracking-wide text-[#5a5a60]">{current.label}</h3>
                    <span className="h-px flex-1 bg-black/10" />
                  </div>
                  <div className="sao-scroll min-h-0 flex-1 overflow-y-auto p-0.5">
                    {category === "status" ? <StatsPanel /> : category === "equipment" ? <EquipmentPanel /> : <EntryList entries={entries} label={current.label} onPick={pick} onHover={setHovered} />}
                  </div>
                  {category !== "status" && category !== "equipment" && (
                    <p className="mt-2 min-h-[34px] border-t border-black/[0.07] px-1.5 pt-2 text-[11.5px] leading-snug text-[#77777d]">{hint}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {confirm && <ConfirmDialog key={confirm} ask={confirm} />}
    </div>
  );
}

/** A plain list of rows (portfolio, travel, environment, music, settings). */
function EntryList({ entries, label, onPick, onHover }: { entries: MenuEntry[]; label: string; onPick: (entry: MenuEntry) => void; onHover: (id: string) => void }) {
  return (
    <div role="menu" aria-label={label} className="flex flex-col gap-1.5">
      {entries.map((entry, i) => (
        <button
          key={entry.id}
          type="button"
          data-row
          role="menuitem"
          aria-current={entry.active || undefined}
          className={`${saoRow} sao-slide-right shrink-0 ${entry.active ? saoRowActive : ""}`}
          style={{ animationDelay: `${40 + Math.min(i, 12) * 25}ms` }}
          onClick={() => onPick(entry)}
          onMouseEnter={() => {
            onHover(entry.id);
            menuSound("hover");
          }}
          onFocus={() => onHover(entry.id)}
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/[0.06] group-hover:bg-white/30 group-focus-visible:bg-white/30">
            <MenuIcon name={entry.icon} className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate font-medium">{entry.label}</span>
            {entry.sub && <span className="block truncate text-[11px] opacity-75">{entry.sub}</span>}
          </span>
          {entry.swatches?.map((color) => (
            <span key={color} className="h-3.5 w-3.5 shrink-0 rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.15)] ring-1 ring-white" style={{ background: color }} />
          ))}
          {entry.active && <MenuIcon name="check" className="h-4 w-4 shrink-0" strokeWidth={2.4} />}
        </button>
      ))}
    </div>
  );
}

const CONFIRM: Record<MenuConfirm, { title: string; question: string; detail: string; yes: string; run: () => void }> = {
  logout: { title: "Log out", question: "Are you sure you want to log out?", detail: "You'll go back to bed, sleep off your HP and wake up again next time.", yes: "Yes, log out", run: logOut },
  reset: {
    title: "Start over",
    question: "Go back to level 1?",
    detail: "Your level, stats, titles and quests are erased. This can't be undone.",
    yes: "Yes, start over",
    run: () => {
      useProgressStore.getState().reset();
      useMenuStore.getState().setConfirm(null);
      menuSound("confirm");
    },
  },
};

/** A confirmation box with the round ○ / ✕ buttons. */
function ConfirmDialog({ ask }: { ask: MenuConfirm }) {
  const { title, question, detail, yes, run } = CONFIRM[ask];
  const setConfirm = useMenuStore((s) => s.setConfirm);
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => ok.current?.focus(), []);
  return (
    <div className="absolute inset-0 z-10 grid place-items-center">
      <div role="alertdialog" aria-label={title} className={`${saoPanel} sao-pop w-[300px] overflow-hidden text-center`}>
        <p className="border-b border-black/[0.07] bg-black/[0.03] py-2 text-[11px] font-semibold tracking-wide text-[#5a5a60]">{title}</p>
        <p className="px-6 pt-4 pb-1 text-[14px] font-medium text-[#4a4a50]">{question}</p>
        <p className="px-6 text-[11.5px] text-[#77777d]">{detail}</p>
        <div className="flex justify-center gap-6 py-4">
          <button
            ref={ok}
            type="button"
            aria-label={yes}
            onClick={run}
            className="grid h-11 w-11 place-items-center rounded-full bg-linear-to-b from-[#7cc4ff] to-[#2f86e0] text-white shadow-[0_3px_10px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.6)] ring-1 ring-black/10 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cc4ff]"
          >
            <MenuIcon name="ring" className="h-5 w-5" strokeWidth={2.6} />
          </button>
          <button
            type="button"
            aria-label="Cancel"
            onClick={() => {
              menuSound("back");
              setConfirm(null);
            }}
            className="grid h-11 w-11 place-items-center rounded-full bg-linear-to-b from-[#ff8c8c] to-[#de3b3b] text-white shadow-[0_3px_10px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.6)] ring-1 ring-black/10 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8c8c]"
          >
            <MenuIcon name="close" className="h-5 w-5" strokeWidth={2.6} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** The flash of light before a page opens from the menu. */
function MenuTravel() {
  const travel = useMenuStore((s) => s.travel);
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!travel) return;
    router.prefetch(travel);
    const timer = window.setTimeout(() => router.push(travel), reducedMotion ? 120 : 760);
    return () => window.clearTimeout(timer);
  }, [travel, reducedMotion, router]);

  if (!travel) return null;
  return (
    <div aria-hidden className="pointer-events-auto absolute inset-0 z-40 overflow-hidden">
      <div className="sao-travel-flash absolute inset-0 bg-white" />
      <div className="sao-travel-line absolute inset-x-0 top-1/2 h-[3px] bg-[#ffb13d] shadow-[0_0_30px_10px_rgba(255,190,90,0.7)]" />
    </div>
  );
}
