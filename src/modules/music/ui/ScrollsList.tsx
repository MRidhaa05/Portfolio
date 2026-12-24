import { useEffect, useRef, type ReactNode, type WheelEvent } from "react";
import { TV_LIST } from "./TvList";

const listIn = (screen: Element | null | undefined) => screen?.querySelector<HTMLElement>(TV_LIST);

/** Wheel handler for the whole TV: with a list open it moves the list, not the room's camera. */
export function wheelToList(e: WheelEvent<HTMLElement>) {
  const list = listIn(e.currentTarget);
  if (!list) return;
  e.stopPropagation();
  // The list and `ScrollsList` scroll by themselves; the tabs and the edges need a hand.
  if (!(e.target as Element).closest(`${TV_LIST}, [data-scrolls-list]`)) list.scrollTop += e.deltaY * (e.deltaMode ? 40 : 1);
}

/**
 * Content next to a list that scrolls the list when you use the wheel over it. Spotify's
 * player is another site's page, so the wheel never reaches our code there. The browser does
 * hand on scrolling the player has no use for, to the box around it: this one. It scrolls as
 * far as the list does, unseen (the content sticks), and the two follow each other.
 */
export function ScrollsList({ open, children }: { /** Changes when another list opens. */ open: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const spacer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const [outer, space] = [box.current, spacer.current];
    const list = listIn(outer?.parentElement);
    if (!outer || !space || !list) return;
    const follow = (to: HTMLElement, from: HTMLElement) => {
      if (Math.abs(to.scrollTop - from.scrollTop) >= 1) to.scrollTop = from.scrollTop;
    };
    const fit = () => {
      space.style.height = `${list.scrollHeight - list.clientHeight}px`;
      follow(outer, list);
    };
    const onList = () => follow(outer, list);
    const onBox = () => follow(list, outer);
    const sizes = new ResizeObserver(fit);
    for (const el of [list, ...list.children]) sizes.observe(el);
    list.addEventListener("scroll", onList);
    outer.addEventListener("scroll", onBox);
    return () => {
      sizes.disconnect();
      list.removeEventListener("scroll", onList);
      outer.removeEventListener("scroll", onBox);
      space.style.height = "0";
    };
  }, [open]);

  return (
    <div ref={box} data-scrolls-list className="min-w-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none]">
      <div className="sticky top-0 flex h-full flex-col justify-center gap-6">{children}</div>
      <div ref={spacer} />
    </div>
  );
}
