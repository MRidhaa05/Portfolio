"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/shared/ui";
import { NOTEBOOK_DESK } from "../../config/notebook";
import { pageText } from "../../lib/notebookPages";
import { useMenuStore } from "../../model/menu.store";
import { useNotebookStore } from "../../model/notebook.store";
import { useRoomStore } from "../../model/room.store";
import { useNotebookPages } from "./useNotebookPages";

/** At the desk: a button to pick up the notebook, then previous / next page and putting it back. */
export function NotebookHud() {
  const atDesk = useRoomStore((s) => s.focusedId === NOTEBOOK_DESK && s.entering === null);
  const menuOpen = useMenuStore((s) => s.phase !== "closed");
  const { phase, spread, spreads, turning, open, close, turn } = useNotebookStore();
  const pages = useNotebookPages();
  const enabled = atDesk && !menuOpen;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const { phase } = useNotebookStore.getState();
      const out = phase === "coming" || phase === "reading";
      if (event.code === "KeyN" && !event.repeat) (out ? close : open)();
      else if (out && event.key === "Escape") close();
      else if (out && event.key === "ArrowRight") turn(1);
      else if (out && event.key === "ArrowLeft") turn(-1);
      else return;
      // Handled here first, so Esc puts the book back before it leaves the desk.
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [enabled, open, close, turn]);

  // The buttons need the mouse.
  useEffect(() => {
    if (phase === "coming" && document.pointerLockElement) document.exitPointerLock();
  }, [phase]);

  if (!enabled) return null;
  const reading = phase === "reading";
  const at = spread + (turning ?? 0);
  const credits = [pages[at * 2], pages[at * 2 + 1]].find((p) => p?.kind === "credits");
  return (
    <div className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center gap-2 px-5 ${phase === "desk" ? "bottom-20" : "bottom-6"}`}>
      {phase === "desk" ? (
        <Button className="pointer-events-auto" onClick={open}>
          Read my notebook (N)
        </Button>
      ) : phase === "leaving" ? null : (
        <div role="group" aria-label="Notebook" className="pointer-events-auto flex items-center gap-2">
          <Button onClick={() => turn(-1)} disabled={!reading || at === 0} className="disabled:opacity-40">
            ← Previous
          </Button>
          <span className="rounded-full bg-white/70 px-3 py-2 text-xs text-neutral-700 tabular-nums ring-1 ring-black/5 backdrop-blur">
            {at + 1} / {spreads}
          </span>
          <Button onClick={() => turn(1)} disabled={!reading || at >= spreads - 1} className="disabled:opacity-40">
            Next →
          </Button>
          {credits?.kind === "credits" && (
            <ButtonLink href={credits.href} target="_blank">
              {credits.link}
            </ButtonLink>
          )}
          <Button onClick={close}>Put it back (Esc)</Button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {reading && !turning ? `${pageText(pages[spread * 2])} ${pageText(pages[spread * 2 + 1])}` : ""}
      </p>
    </div>
  );
}
