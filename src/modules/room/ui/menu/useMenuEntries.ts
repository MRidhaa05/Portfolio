"use client";

import { CAT_COATS, MAT_DESIGNS } from "@/modules/assets";
import { MUSIC, useMusicStore } from "@/modules/music";
import { TIME_OF_DAY, TIMES_OF_DAY } from "../../config/timeOfDay";
import { TRAVEL_SPOTS } from "../../content/menu";
import { useCatStore } from "../../model/cat.store";
import { useEnvironmentStore } from "../../model/environment.store";
import { useMatDesignStore } from "../../model/matDesign.store";
import { useMenuStore, type MenuCategory } from "../../model/menu.store";
import { useRoomStore } from "../../model/room.store";
import { closeSystemMenu, travelToItem, travelToPage } from "./actions";
import type { IconName } from "./MenuIcon";

/** One row in a sub-menu. */
export interface MenuEntry {
  id: string;
  label: string;
  sub?: string;
  icon: IconName;
  /** Shown under the list while the row is hovered. */
  hint: string;
  /** Currently on / selected (e.g. the outfit you're wearing). */
  active?: boolean;
  /** Colour dots on the right (outfit colours, music theme). */
  swatches?: string[];
  onSelect: () => void;
}

export const CATEGORIES: { id: MenuCategory; label: string; icon: IconName; hint: string }[] = [
  { id: "portfolio", label: "Portfolio", icon: "portfolio", hint: "My work, projects and how to reach me." },
  { id: "status", label: "Status", icon: "user", hint: "Level, stats and titles." },
  { id: "quests", label: "Quests", icon: "quest", hint: "Daily and side quests." },
  { id: "equipment", label: "Equipment", icon: "equipment", hint: "Change what I'm wearing." },
  { id: "cat", label: "Cat", icon: "cat", hint: "Choose the cat's colour." },
  { id: "mat", label: "Prayer mat", icon: "mat", hint: "Choose the prayer mat's design." },
  { id: "travel", label: "Travel", icon: "travel", hint: "Jump to any spot in the room." },
  { id: "time", label: "Environment", icon: "time", hint: "Set the time of day in the room." },
  { id: "music", label: "Music", icon: "music", hint: "Put something on the music TV." },
  { id: "settings", label: "Settings", icon: "settings", hint: "Sounds and logging out." },
];

/** The rows of the selected sub-menu, wired to the room, avatar and music stores. */
export function useMenuEntries(category: MenuCategory | null): MenuEntry[] {
  const time = useEnvironmentStore((s) => s.time);
  const live = useEnvironmentStore((s) => s.live);
  const setTime = useEnvironmentStore((s) => s.setTime);
  const setLive = useEnvironmentStore((s) => s.setLive);
  const channelId = useMusicStore((s) => s.channelId);
  const playing = useMusicStore((s) => s.playing);
  const tune = useMusicStore((s) => s.tune);
  const sounds = useMenuStore((s) => s.sounds);
  const ambient = useMenuStore((s) => s.ambient);
  const setAmbient = useMenuStore((s) => s.setAmbient);
  const setSounds = useMenuStore((s) => s.setSounds);
  const setConfirm = useMenuStore((s) => s.setConfirm);
  const mode = useRoomStore((s) => s.mode);
  const coat = useCatStore((s) => s.coat);
  const setCoat = useCatStore((s) => s.setCoat);
  const design = useMatDesignStore((s) => s.design);
  const setDesign = useMatDesignStore((s) => s.setDesign);

  switch (category) {
    case "portfolio":
      return [
        { id: "open", label: "Open portfolio", sub: "About me", icon: "monitor", hint: "Dive straight into my portfolio website.", onSelect: () => travelToPage("/portfolio") },
        { id: "projects", label: "Projects", sub: "What I've built", icon: "folder", hint: "Jump to my projects.", onSelect: () => travelToPage("/portfolio#projects") },
        { id: "contact", label: "Contact", sub: "Get in touch", icon: "mail", hint: "Jump to my contact details.", onSelect: () => travelToPage("/portfolio#contact") },
        { id: "desk", label: "Sit at my computer", sub: "The long way", icon: "user", hint: "Teleport to my desk and use the computer yourself.", onSelect: () => travelToItem("desk") },
      ];
    case "cat":
      return CAT_COATS.map((c) => ({
        id: c.id,
        label: c.name,
        icon: "cat" as const,
        hint: `Make the cat ${c.name.toLowerCase()}.`,
        active: c.id === coat,
        swatches: [...c.swatches],
        onSelect: () => setCoat(c.id),
      }));
    case "mat":
      return MAT_DESIGNS.map((d) => ({
        id: d.id,
        label: d.name,
        icon: "mat" as const,
        hint: d.description,
        active: d.id === design,
        swatches: [...d.swatches],
        onSelect: () => setDesign(d.id),
      }));
    case "time":
      return [
        ...TIMES_OF_DAY.map((id) => ({
          id,
          label: TIME_OF_DAY[id].label,
          sub: TIME_OF_DAY[id].clock,
          icon: id,
          hint: `Set the room to ${TIME_OF_DAY[id].label.toLowerCase()} — watch the light through the window change.`,
          active: !live && time === id,
          onSelect: () => setTime(id),
        })),
        { id: "live", label: "Live", sub: "Match my clock", icon: "live", hint: "Follow your own local time (checked every minute).", active: live, onSelect: () => setLive(!live) },
      ];
    case "travel":
      return [
        ...TRAVEL_SPOTS.map((spot) => ({ id: spot.id, label: spot.label, icon: "pin" as const, hint: spot.hint, onSelect: () => travelToItem(spot.id) })),
        {
          id: "walk",
          label: "Walk around",
          sub: "First person",
          icon: "walk",
          hint: "Explore the room on foot (W A S D).",
          active: mode === "firstPerson",
          onSelect: () => {
            if (mode === "firstPerson") return closeSystemMenu();
            closeSystemMenu(false);
            useRoomStore.getState().enterFirstPerson();
          },
        },
        {
          id: "overview",
          label: "Room overview",
          sub: "Bird's-eye view",
          icon: "eye",
          hint: "Step back and see the whole room.",
          onSelect: () => {
            closeSystemMenu(false);
            useRoomStore.setState({ mode: "overview", focusedId: null, avatarReach: null });
          },
        },
      ];
    case "music":
      return [
        ...MUSIC.map((channel) => ({
          id: channel.id,
          label: channel.name,
          sub: channel.subtitle,
          icon: "note" as const,
          hint: channel.spotify ? `Play ${channel.name} on the music TV.` : `Tune the music TV to ${channel.name} (add a Spotify link to hear it).`,
          active: playing && channel.id === channelId,
          swatches: [channel.theme.accent],
          onSelect: () => tune(channel.id),
        })),
        { id: "wall", label: "Go to the music wall", icon: "pin", hint: "Teleport to the TV.", onSelect: () => travelToItem("music-tv") },
      ];
    case "settings":
      return [
        {
          id: "sounds",
          label: "Menu sounds",
          sub: sounds ? "On" : "Off",
          icon: sounds ? "sound" : "mute",
          hint: "Chimes when the menu opens and you pick things.",
          active: sounds,
          onSelect: () => setSounds(!sounds),
        },
        {
          id: "ambient",
          label: "Ambient sound",
          sub: ambient ? "On" : "Off",
          icon: ambient ? "sound" : "mute",
          hint: "Room tone, the PC humming when you're near it, crickets at night.",
          active: ambient,
          onSelect: () => setAmbient(!ambient),
        },
        { id: "reset", label: "Start over", sub: "Level, stats and quests", icon: "quest", hint: "Go back to level 1. This can't be undone.", onSelect: () => setConfirm("reset") },
        { id: "logout", label: "Log out", icon: "logout", hint: "Go back to bed. You'll wake up again next time you walk around.", onSelect: () => setConfirm("logout") },
      ];
    default:
      return [];
  }
}
