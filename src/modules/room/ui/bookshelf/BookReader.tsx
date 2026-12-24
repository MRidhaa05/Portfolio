"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { Picture } from "@/modules/portfolio";
import { useReducedMotion } from "@/shared/three";
import { Button } from "@/shared/ui";
import type { ShelfBook } from "../../lib/shelfBooks";
import { useRoomStore } from "../../model/room.store";
import { useShelfStore } from "../../model/shelf.store";
import { BookCover, BookPageView } from "./BookPageView";
import { openShelfBook, SHELF_ID, shelves } from "./books";

/** Wide enough for two pages side by side. */
const TWO_PAGES = "(min-width: 820px)";
const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(TWO_PAGES);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const useTwoPages = () => useSyncExternalStore(subscribe, () => window.matchMedia(TWO_PAGES).matches, () => true);

/** A page being turned: a sheet with a front and a back, swinging over the fold. */
function Leaf({ direction, front, back, onDone }: { direction: 1 | -1; front: ReactNode; back: ReactNode; onDone: () => void }) {
  const face = "absolute inset-0 backface-hidden";
  return (
    <div
      className={`absolute inset-y-0 z-10 w-1/2 transform-3d ${direction === 1 ? "book-turn-next right-0 origin-left" : "book-turn-back left-0 origin-right"}`}
      onAnimationEnd={(e) => e.target === e.currentTarget && onDone()}
    >
      <div className={face}>{front}</div>
      <div className={`${face} rotate-y-180`}>{back}</div>
    </div>
  );
}

function OpenBook({ book, onClose }: { book: ShelfBook; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const still = useReducedMotion();
  const twoPages = useTwoPages();
  const [at, setAt] = useState(0);
  // It arrives closed; the first thing to turn is its cover.
  const [leaf, setTurning] = useState<"cover" | 1 | -1 | null>("cover");
  const [zoomed, setZoomed] = useState<Picture | null>(null);

  const { pages, color } = book;
  const step = twoPages ? 2 : 1;
  const left = twoPages ? at - (at % 2) : at;
  const last = pages.length - step;
  const animated = twoPages && !still;
  // (One page at a time, or with less motion, pages just change.)
  const turning = animated ? leaf : null;

  const turn = useCallback(
    (direction: 1 | -1) => {
      const to = left + direction * step;
      if (turning || to < 0 || to > last) return;
      if (animated) setTurning(direction);
      else setAt(to);
    },
    [animated, last, left, step, turning],
  );
  const turned = () => {
    if (turning === 1 || turning === -1) setAt(left + turning * step);
    setTurning(null);
  };

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (zoomed) setZoomed(null);
        else onClose();
      } else if (event.key === "ArrowRight" && !zoomed) turn(1);
      else if (event.key === "ArrowLeft" && !zoomed) turn(-1);
      else return;
      // Handled here first, so Esc closes the book before it leaves the shelf.
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, turn, zoomed]);

  const page = (i: number, side: "left" | "right") => <BookPageView key={i} page={pages[i]} side={side} color={color} onZoom={setZoomed} />;
  const opening = turning === "cover";
  const next = turning === 1;
  const back = turning === -1;
  // The page's height; its width and the size of its type follow from it.
  const size = { "--page": twoPages ? "min(76dvh, 62vw)" : "min(74dvh, 122vw)", fontSize: "max(11.5px, calc(var(--page) / 37))", height: "var(--page)", width: `calc(var(--page) * ${twoPages ? 1.5 : 0.75})` } as CSSProperties;

  return (
    <dialog
      ref={dialog}
      aria-label={book.title}
      onCancel={(e) => e.preventDefault()}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="book-reader m-0 h-dvh max-h-none w-screen max-w-none place-content-center justify-items-center gap-4 bg-transparent open:grid backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className={`relative perspective-[2400px] ${opening ? "book-arrive" : ""}`} style={size}>
        {/* The cover boards, just showing round the pages. */}
        <div className={`absolute -inset-y-[0.45em] -right-[0.45em] rounded-[0.5em] shadow-[0_1.6em_3em_rgba(0,0,0,0.45)] ${opening ? "left-1/2" : "-left-[0.45em]"}`} style={{ background: color }} />
        <div className="absolute inset-0 flex transform-3d">
          {twoPages ? (
            <>
              <div className={`h-full w-1/2 ${opening ? "invisible" : ""}`}>{page(back ? left - 2 : left, "left")}</div>
              <div className="h-full w-1/2">{page(next ? left + 3 : left + 1, "right")}</div>
              {opening && <Leaf direction={1} front={<BookCover title={book.title} by={book.by} color={color} />} back={page(0, "left")} onDone={turned} />}
              {next && <Leaf direction={1} front={page(left + 1, "right")} back={page(left + 2, "left")} onDone={turned} />}
              {back && <Leaf direction={-1} front={page(left, "left")} back={page(left - 1, "right")} onDone={turned} />}
            </>
          ) : (
            page(left, "right")
          )}
        </div>
      </div>

      <div role="group" aria-label="Pages" className="mt-3 flex items-center gap-2">
        {pages.length > step && (
          <>
            <Button onClick={() => turn(-1)} disabled={left === 0} className="disabled:opacity-40">
              ← Previous
            </Button>
            <span className="rounded-full bg-white/80 px-3 py-2 text-xs text-neutral-700 tabular-nums" aria-live="polite">
              {Math.floor(left / step) + 1} / {Math.ceil(pages.length / step)}
            </span>
            <Button onClick={() => turn(1)} disabled={left >= last} className="disabled:opacity-40">
              Next →
            </Button>
          </>
        )}
        <Button onClick={onClose}>Put it back</Button>
      </div>

      {zoomed?.src && (
        <button type="button" autoFocus aria-label="Close the picture" onClick={() => setZoomed(null)} className="fixed inset-0 z-20 flex cursor-zoom-out flex-col bg-black/90 p-4 sm:p-8">
          <span className="relative min-h-0 w-full flex-1">
            <Image src={zoomed.src} alt={zoomed.caption} fill sizes="100vw" className="object-contain" />
          </span>
          <span className="mt-3 w-full text-center text-sm text-white/85">{zoomed.caption}</span>
        </button>
      )}
    </dialog>
  );
}

/**
 * The 2D side of the bookshelf: the open book, and (for the keyboard and screen readers) a
 * list of what's on the shelves that shows up when you tab to it.
 */
export function BookReader() {
  const atShelf = useRoomStore((s) => s.focusedId === SHELF_ID && s.entering === null);
  const openId = useShelfStore((s) => s.openId);
  const close = useShelfStore((s) => s.close);
  if (!atShelf) return null;
  const books = shelves.flat();
  const book = books.find((b) => b.id === openId);
  return (
    <>
      <nav aria-label="Books on the shelf" className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:inset-x-5 focus-within:bottom-20 focus-within:z-20 focus-within:flex focus-within:flex-wrap focus-within:justify-center focus-within:gap-2">
        {books.map((b) => (
          <Button key={b.id} onClick={() => openShelfBook(b)}>
            {b.title}
          </Button>
        ))}
      </nav>
      {book && <OpenBook key={book.id} book={book} onClose={close} />}
    </>
  );
}
