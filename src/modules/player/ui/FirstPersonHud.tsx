"use client";

import { Button } from "@/shared/ui";
import { usePlayerStore } from "../model/player.store";

const CONTROLS: [string, string][] = [
  ["W A S D", "Walk"],
  ["Shift", "Run"],
  ["Space", "Jump"],
  ["C", "Crouch (hold)"],
  ["Mouse", "Look around"],
  ["E", "Interact"],
  ["M", "System menu"],
  ["Esc", "Pause"],
];

/** 2D overlay for first-person mode: crosshair, "Press E" prompt and the pause/start screen. */
export function FirstPersonHud({ onExit }: { onExit: () => void }) {
  const locked = usePlayerStore((s) => s.locked);
  const prompt = usePlayerStore((s) => s.prompt);
  const requestLock = usePlayerStore((s) => s.requestLock);

  if (locked) {
    return (
      <div className="pointer-events-none absolute inset-0 z-10">
        <div className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.45)]" />
        {prompt && (
          <div className="absolute top-[calc(50%+24px)] left-1/2 max-w-xs -translate-x-1/2 rounded-xl bg-neutral-900/80 px-3 py-2 text-center text-white shadow-lg backdrop-blur-sm">
            <p className="text-xs font-semibold">{prompt.label}</p>
            {prompt.usable && (
              <p className="mt-0.5 text-[11px] whitespace-nowrap text-white/85">
                <kbd className="mr-1.5 rounded bg-white/20 px-1.5 font-sans">E</kbd>
                {prompt.action ?? "Take a closer look"}
              </p>
            )}
            {prompt.credit && <p className="mt-1 text-[9.5px] leading-tight text-white/45">{prompt.credit}</p>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-neutral-900/25 p-6 backdrop-blur-[2px]">
      <div className="w-full max-w-sm rounded-2xl bg-white/95 p-6 text-neutral-900 shadow-xl ring-1 ring-black/5">
        <h2 className="text-lg font-semibold tracking-tight">Explore the room</h2>
        <p className="mt-1 text-sm text-neutral-600">Walk around in first person. Press E on objects to take a closer look.</p>
        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {CONTROLS.map(([key, action]) => (
            <div key={key} className="contents">
              <dt>
                <kbd className="rounded-md bg-neutral-100 px-2 py-0.5 font-sans text-xs font-medium ring-1 ring-black/10">{key}</kbd>
              </dt>
              <dd className="text-neutral-600">{action}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="solid" onClick={requestLock} autoFocus>
            Click to start
          </Button>
          <Button onClick={onExit}>Back to overview</Button>
        </div>
      </div>
    </div>
  );
}
