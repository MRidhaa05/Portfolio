"use client";

import { useEffect } from "react";
import { MAT_DESIGNS, matDesign } from "@/modules/assets";
import { usePlayerStore } from "@/modules/player";
import { isMatTask } from "../../lib/matTasks";
import { useMatDesignStore } from "../../model/matDesign.store";
import { useMenuStore } from "../../model/menu.store";
import { usePrayerMatStore } from "../../model/prayerMat.store";
import { useRoomStore } from "../../model/room.store";

/** Walking around, with the mat in your hands or in front of you: R gives it another pattern. */
export function MatDesignHint() {
  const atMat = usePlayerStore((s) => s.locked && isMatTask(s.prompt?.id));
  const locked = usePlayerStore((s) => s.locked);
  const carried = usePrayerMatStore((s) => s.phase === "carried");
  const walking = useRoomStore((s) => s.mode === "firstPerson");
  const menuOpen = useMenuStore((s) => s.phase !== "closed");
  return walking && !menuOpen && (atMat || (carried && locked)) ? <Hint /> : null;
}

function Hint() {
  const design = useMatDesignStore((s) => s.design);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "KeyR" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) useMatDesignStore.getState().next();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  return (
    <p aria-live="polite" className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-xl bg-neutral-900/80 px-3 py-2 text-[11px] whitespace-nowrap text-white/85 shadow-lg backdrop-blur-sm">
      <kbd className="mr-1.5 rounded bg-white/20 px-1.5 font-sans">R</kbd>
      Change the design
      <span className="ml-2 font-semibold text-white">{matDesign(design).name}</span>
      <span className="ml-1.5 text-white/60 tabular-nums">
        {MAT_DESIGNS.findIndex((d) => d.id === design) + 1} of {MAT_DESIGNS.length}
      </span>
    </p>
  );
}
