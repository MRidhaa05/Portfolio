"use client";

import { readLook, useOutfitStore } from "@/modules/avatar";
import { chess } from "@/modules/assets";
import { useMusicStore } from "@/modules/music";
import { useEffect } from "react";
import { DEADLIFT } from "../config/deadlift";
import { DUMBBELLS } from "../config/dumbbells";
import { bedIsMade, useBedStore } from "../model/bed.store";
import { useDeadliftStore } from "../model/deadlift.store";
import { useDumbbellStore } from "../model/dumbbell.store";
import { useEnvironmentStore } from "../model/environment.store";
import { useMenuStore } from "../model/menu.store";
import { useProgressStore } from "../model/progress.store";
import { useRoomStore } from "../model/room.store";

/** HP you get back per second while not lifting. */
const RECOVERY = 0.8;

/** In the middle of a set (no rest until you stop). */
function isLifting() {
  const at = useRoomStore.getState().focusedId;
  if (at === DEADLIFT.itemId) return true;
  return (at === DUMBBELLS.rackId || at === DUMBBELLS.benchId) && useDumbbellStore.getState().phase !== "pick";
}

/**
 * Watches what happens in the room and counts it towards the quests, so the bed, the
 * lifting games and the rest don't need to know quests exist. Also loads your saved
 * progress, starts a new day at midnight and recovers HP over time.
 */
export function QuestTracker() {
  useEffect(() => {
    const progress = useProgressStore;
    const count = progress.getState().record;
    let stops: (() => void)[] = [];
    let gone = false;

    const watch = () => {
      if (gone) return;
      const { outfitId, checkDay, ...saved } = progress.getState();
      const [look, mix] = [readLook(saved.look), readLook(saved.mix)];
      useOutfitStore.setState({ mix });
      if (look) useOutfitStore.getState().setLook(look);
      else useOutfitStore.getState().wear(outfitId);
      checkDay();
      stops = [
        useBedStore.subscribe((now, before) => {
          if (bedIsMade(now) && !bedIsMade(before)) count("make-bed");
        }),
        useDeadliftStore.subscribe((now, before) => {
          if (now.reps <= before.reps) return;
          count("deadlift-rep");
          count("any-rep");
          count("deadlift-set", now.reps);
          progress.getState().tire(before.reps);
        }),
        useDumbbellStore.subscribe((now, before) => {
          if (now.reps <= before.reps) return;
          count("dumbbell-rep");
          count("any-rep");
          progress.getState().tire(before.reps);
        }),
        useOutfitStore.subscribe((now, before) => {
          if (now.look === before.look) return;
          progress.setState({ outfitId: now.outfitId, look: now.look, mix: now.mix });
          if (now.outfitId !== before.outfitId) count("wear", 1, now.outfitId);
        }),
        // (Only your own moves: he doesn't do your homework.)
        chess.useChessStore.subscribe((now, before) => {
          if (now.yourMoves > before.yourMoves) count("chess-move");
          if (now.finished > before.finished) count("chess-game");
          if (now.won > before.won) count("chess-win");
          if (now.lessonsDone !== before.lessonsDone) for (const id of now.lessonsDone) count("chess-lesson", 1, id);
        }),
        useEnvironmentStore.subscribe((now, before) => {
          if (now.time !== before.time) count("time", 1, now.time);
        }),
        useMusicStore.subscribe((now, before) => {
          if (now.playing && (!before.playing || now.channelId !== before.channelId)) count("music");
        }),
        useMenuStore.subscribe((now, before) => {
          if (now.travel && !before.travel) count("portfolio");
        }),
        useRoomStore.subscribe((now, before) => {
          if (now.focusedId && now.focusedId !== before.focusedId) count("visit", 1, now.focusedId);
          if (now.entering && !before.entering) count("portfolio");
          if (now.awake && !before.awake) progress.getState().greet();
          if (!now.awake && before.awake) progress.getState().rest(); // a good sleep
        }),
      ];
      count("time", 1, useEnvironmentStore.getState().time);
    };

    void Promise.resolve(progress.persist.rehydrate()).then(watch);
    const timer = window.setInterval(() => {
      const p = progress.getState();
      p.checkDay();
      if (!isLifting()) p.rest(RECOVERY);
    }, 1000);
    return () => {
      gone = true;
      stops.forEach((stop) => stop());
      window.clearInterval(timer);
    };
  }, []);
  return null;
}
