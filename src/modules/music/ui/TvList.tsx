import type { ComponentProps, CSSProperties } from "react";

/** Finds the open list on the TV. */
export const TV_LIST = "[data-tv-list]";

/** A scrolling list on the TV. Over it, the wheel and the scrollbar move the list, not the room's camera. */
export function TvList(props: ComponentProps<"div">) {
  return (
    <div
      data-tv-list
      className="sao-scroll -mr-3 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain pr-3"
      style={{ "--thumb": "rgba(255,255,255,0.35)" } as CSSProperties}
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      {...props}
    />
  );
}
