"use client";

import { getAsset } from "@/modules/assets";
import { FirstPersonHud } from "@/modules/player";
import { siteConfig } from "@/shared/config";
import { Button, ButtonLink } from "@/shared/ui";
import { roomLayout } from "../config/layout";
import { useEnvironmentStore } from "../model/environment.store";
import { useMenuStore } from "../model/menu.store";
import { isHoldingNotebook, useNotebookStore } from "../model/notebook.store";
import { useRoomStore } from "../model/room.store";
import { ThingsToDo } from "./ThingsToDo";
import { MenuLauncher } from "./menu/MenuLauncher";
import { WakeOverlay } from "./WakeOverlay";

/** 2D overlay on top of the 3D scene: who you are, hints, and navigation. */
export function RoomHud() {
  const mode = useRoomStore((s) => s.mode);
  const focusedId = useRoomStore((s) => s.focusedId);
  const clearFocus = useRoomStore((s) => s.clearFocus);
  const enterFirstPerson = useRoomStore((s) => s.enterFirstPerson);
  const exitFirstPerson = useRoomStore((s) => s.exitFirstPerson);
  const seatedInFirstPerson = useRoomStore((s) => s.focusView === "firstPerson");
  const menuOpen = useMenuStore((s) => s.phase !== "closed");
  // Light text on the dark night-time background.
  const night = useEnvironmentStore((s) => s.time === "night");

  const hasNotebook = useNotebookStore(isHoldingNotebook) && focusedId === "desk";

  if (mode === "firstPerson") {
    // The menu frees the mouse; don't show the pause screen under it.
    if (menuOpen) return null;
    return (
      <>
        <FirstPersonHud onExit={exitFirstPerson} />
        <ThingsToDo />
        <MenuLauncher />
      </>
    );
  }
  if (mode === "waking") return <WakeOverlay />;

  const focusedItem = roomLayout.find((i) => i.id === focusedId);
  const hint = focusedItem
    ? (getAsset(focusedItem.asset).hint ?? "Drag to look around")
    : "Click my computer to open my portfolio · Press M for the menu · Drag to look around · Scroll to zoom";

  // The chess panel has its own way out and needs the corner.
  if (focusedId === "chess" && !menuOpen) return null;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 sm:p-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className={`text-lg font-semibold tracking-tight transition-colors duration-700 ${night ? "text-white" : "text-neutral-900"}`}>{siteConfig.name}</h1>
          <p className={`text-sm transition-colors duration-700 ${night ? "text-white/70" : "text-neutral-600"}`}>{siteConfig.role}</p>
        </div>
        <nav className="pointer-events-auto flex flex-wrap justify-end gap-2">
          {focusedItem ? (
            <Button onClick={clearFocus}>{seatedInFirstPerson ? "← Step back (Esc)" : "← Back to room (Esc)"}</Button>
          ) : (
            // First person needs a keyboard and mouse, so it's hidden on touch screens.
            <Button onClick={enterFirstPerson} className="hidden pointer-fine:inline-flex">
              Walk around the room
            </Button>
          )}
          <ButtonLink href="/portfolio" variant="solid">
            Skip to portfolio →
          </ButtonLink>
        </nav>
      </header>
      {!menuOpen && !hasNotebook && <p className="self-center rounded-full bg-white/70 px-4 py-2 text-xs text-neutral-700 ring-1 ring-black/5 backdrop-blur">
        {hint}
      </p>}
      <MenuLauncher />
    </div>
  );
}
