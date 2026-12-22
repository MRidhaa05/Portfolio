"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useReducedMotion } from "@/shared/three";
import { useMenuStore, type MenuCategory } from "../../model/menu.store";
import { useRoomStore } from "../../model/room.store";
import { closeSystemMenu, logOut, menuSound } from "./actions";
import { MenuIcon } from "./MenuIcon";
import { StatusPanel } from "./StatusPanel";
import { saoPanel, saoRound, saoRoundActive, saoRow, saoRowActive } from "./styles";
import { CATEGORIES, useMenuEntries, type MenuEntry } from "./useMenuEntries";
import { useMenuShortcuts } from "./useMenuShortcuts";

/** Main buttons: size + gap (px), for lining sub-menus up with them. */
const STEP = 54 + 12;

/**
 * The floating system menu: a column of round buttons that drops in with a chime,
 * a sub-menu that slides out beside the selected one, and your player card on
 * the left. Open it with M, a two-finger swipe down, or right-drag down.
 */
export function SystemMenu() {
  const phase = useMenuStore((s) => s.phase);
  const mode = useRoomStore((s) => s.mode);
  const entering = useRoomStore((s) => s.entering);
  useMenuShortcuts(mode !== "waking" && !entering);

  return (
    <>
      {phase !== "closed" && <MenuOverlay closing={phase === "closing"} />}
      <MenuTravel />
    </>
  );
}

function MenuOverlay({ closing }: { closing: boolean }) {
  const category = useMenuStore((s) => s.category);
  const confirm = useMenuStore((s) => s.confirm);
  const select = useMenuStore((s) => s.select);
  const entries = useMenuEntries(category);
  const [hovered, setHovered] = useState<string | null>(null);
  const column = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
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
        <div ref={column} onKeyDown={onColumnKey} className="relative flex flex-col gap-3" role="menu" aria-label="Main menu">
          {CATEGORIES.map((c, i) => {
            const active = c.id === category;
            return (
              <div key={c.id} className="sao-drop relative" style={{ animationDelay: `${i * 45}ms` }}>
                <button
                  type="button"
                  data-row
                  role="menuitem"
                  aria-label={c.label}
                  aria-expanded={active}
                  title={c.label}
                  className={`${saoRound} ${active ? saoRoundActive : ""}`}
                  onClick={() => choose(c.id)}
                  onMouseEnter={() => menuSound("hover")}
                >
                  <MenuIcon name={c.icon} className="h-6 w-6" strokeWidth={1.8} />
                </button>
                {active && (
                  <span aria-hidden className="absolute top-1/2 left-full ml-2 h-0 w-0 -translate-y-1/2 border-y-[7px] border-l-[9px] border-y-transparent border-l-[#f29100] drop-shadow-[0_0_4px_rgba(255,160,30,0.8)]" />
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

        {/* Sub-menu */}
        {current && (
          <div
            key={current.id}
            className={`${saoPanel} sao-slide-right absolute top-0 left-full ml-7 w-[min(276px,calc(100vw-110px))] p-2`}
            style={{ marginTop: categoryIndex * STEP * 0.4 }}
            onMouseLeave={() => setHovered(null)}
          >
            <div className="flex items-center gap-2 px-1.5 pt-1 pb-2">
              <span className="h-px flex-1 bg-black/10" />
              <h3 className="text-[10.5px] font-semibold tracking-[0.28em] text-[#8a8a91] uppercase">{current.label}</h3>
              <span className="h-px flex-1 bg-black/10" />
            </div>
            <div ref={list} onKeyDown={onListKey} role="menu" aria-label={current.label} className="flex max-h-[min(54vh,400px)] flex-col gap-1.5 overflow-y-auto p-0.5">
              {entries.map((entry, i) => (
                <button
                  key={entry.id}
                  type="button"
                  data-row
                  role="menuitem"
                  aria-current={entry.active || undefined}
                  className={`${saoRow} sao-slide-right ${entry.active ? saoRowActive : ""}`}
                  style={{ animationDelay: `${40 + i * 25}ms` }}
                  onClick={() => pick(entry)}
                  onMouseEnter={() => {
                    setHovered(entry.id);
                    menuSound("hover");
                  }}
                  onFocus={() => setHovered(entry.id)}
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/[0.06] group-hover:bg-white/30 group-focus-visible:bg-white/30">
                    <MenuIcon name={entry.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate font-medium">{entry.label}</span>
                    {entry.sub && <span className="block truncate text-[10.5px] opacity-70">{entry.sub}</span>}
                  </span>
                  {entry.swatches && (
                    <span className="flex shrink-0 -space-x-1">
                      {entry.swatches.map((color, j) => (
                        <span key={j} className="h-3.5 w-3.5 rounded-full ring-1 ring-white shadow-[0_0_0_1px_rgba(0,0,0,0.15)]" style={{ background: color }} />
                      ))}
                    </span>
                  )}
                  {entry.active && <MenuIcon name="check" className="h-4 w-4 shrink-0" strokeWidth={2.4} />}
                </button>
              ))}
            </div>
            <p className="mt-2 min-h-[34px] border-t border-black/[0.07] px-1.5 pt-2 text-[11.5px] leading-snug text-[#77777d]">{hint}</p>
          </div>
        )}
      </div>

      {confirm === "logout" && <LogoutDialog />}
    </div>
  );
}

/** A confirmation box with the round ○ / ✕ buttons. */
function LogoutDialog() {
  const setConfirm = useMenuStore((s) => s.setConfirm);
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => ok.current?.focus(), []);
  return (
    <div className="absolute inset-0 z-10 grid place-items-center">
      <div role="alertdialog" aria-label="Log out" className={`${saoPanel} sao-pop w-[300px] overflow-hidden text-center`}>
        <p className="border-b border-black/[0.07] bg-black/[0.03] py-2 text-[11px] font-semibold tracking-[0.28em] text-[#8a8a91] uppercase">Log out</p>
        <p className="px-6 pt-4 pb-1 text-[14px] font-medium text-[#4a4a50]">Are you sure you want to log out?</p>
        <p className="px-6 text-[11.5px] text-[#8a8a91]">You&apos;ll go back to bed and wake up again next time.</p>
        <div className="flex justify-center gap-6 py-4">
          <button
            ref={ok}
            type="button"
            aria-label="Yes, log out"
            onClick={logOut}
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
