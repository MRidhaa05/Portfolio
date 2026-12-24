"use client";

import { useCallback, useMemo, Suspense } from "react";
import { FirstPersonController } from "@/modules/player";
import { useOutfitStore } from "@/modules/avatar";
import { SceneCanvas } from "@/shared/three";
import { roomLayout } from "../config/layout";
import { FLOOR_BOUNDS, OVERVIEW, OVERVIEW_FOV, PLAYER_SPAWN } from "../config/room";
import { useMeasuredVersion } from "../lib/bounds";
import { bedTaskInteractables, BED_TASK } from "../lib/bedTasks";
import { buildColliders, buildInteractables } from "../lib/colliders";
import { handleMatTask, matInteractables } from "../lib/matTasks";
import { effects } from "../lib/progress";
import { currentStats, useProgressStore } from "../model/progress.store";
import { useBedStore } from "../model/bed.store";
import { useMatDesignStore } from "../model/matDesign.store";
import { matHands, usePrayerMatStore } from "../model/prayerMat.store";
import { LayoutCheck } from "./LayoutCheck";
import { useRoomStore } from "../model/room.store";
import { AvatarStandIn } from "./AvatarStandIn";
import { BedCover } from "./BedCover";
import { WakeUpSequence } from "./WakeUpSequence";
import { stationOf, usesEyeView } from "../lib/station";
import { ChessSeat } from "./chess/ChessSeat";
import { CameraRig } from "./CameraRig";
import { MusicWall } from "./MusicWall";
import { DeadliftGame } from "./DeadliftGame";
import { DumbbellGame } from "./DumbbellGame";
import { RoomCat } from "./RoomCat";
import { PlacedItem } from "./PlacedItem";
import { PortfolioBeacon } from "./PortfolioBeacon";
import { DeskNotebook } from "./notebook/DeskNotebook";
import { NotebookFraming } from "./notebook/NotebookFraming";
import { PrayerMatCarry } from "./prayer-mat/PrayerMatCarry";
import { RoomPrayerMat } from "./prayer-mat/RoomPrayerMat";
import { AmbientSound } from "./AmbientSound";
import { ShelfBooks } from "./bookshelf/ShelfBooks";
import { RoomEffects } from "./RoomEffects";
import { StepCounter } from "./StepCounter";
import { SceneWarmUp } from "./SceneWarmUp";
import { RoomLighting } from "./RoomLighting";
import { RoomInterior, RoomShell } from "./RoomShell";
import { ScreenZoom } from "./ScreenZoom";
import { StationEyeCamera } from "./StationEyeCamera";
import { WardrobeFraming } from "./WardrobeFraming";
import { WindowSky } from "./WindowSky";

/** The 3D scene. Loaded client-side only (see RoomExperience). */
export default function RoomCanvas() {
  const mode = useRoomStore((s) => s.mode);
  const focus = useRoomStore((s) => s.focus);
  const hasWalked = useRoomStore((s) => s.hasWalked);
  const playerSpawn = useRoomStore((s) => s.playerSpawn);
  const focusedId = useRoomStore((s) => s.focusedId);
  const focusView = useRoomStore((s) => s.focusView);
  const entering = useRoomStore((s) => s.entering);
  const spawnCount = useRoomStore((s) => s.spawnCount);
  // Using an item you walked up to: seen through your avatar's eyes.
  const eyeStation = useMemo(() => (usesEyeView(focusedId, focusView) ? stationOf(focusedId) : null), [focusView, focusedId]);
  // Rebuilt as each item's real shape gets measured.
  const measuredVersion = useMeasuredVersion();
  const colliders = useMemo(() => buildColliders(roomLayout), [measuredVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const itemInteractables = useMemo(() => buildInteractables(roomLayout), []);
  // Making the bed (optional): the duvet, then each corner as it needs tucking in.
  const bedSpread = useBedStore((s) => s.spread);
  const bedTucked = useBedStore((s) => s.tucked);
  const awake = useRoomStore((s) => s.awake);
  const matPhase = usePrayerMatStore((s) => s.phase);
  const matSpot = usePrayerMatStore((s) => s.spot);
  const design = useMatDesignStore((s) => s.design);
  const interactables = useMemo(() => {
    const mat = matInteractables(matPhase, matSpot, design);
    if (matPhase === "carried") return mat; // your hands are full
    const bed = awake ? bedTaskInteractables({ spread: bedSpread, tucked: bedTucked }) : [];
    return [...bed, ...mat, ...itemInteractables];
  }, [awake, bedSpread, bedTucked, matPhase, matSpot, design, itemInteractables]);

  // Agility and Sense, from your level, outfit and title.
  const level = useProgressStore((s) => s.level);
  const stats = useProgressStore((s) => s.stats);
  const title = useProgressStore((s) => s.title);
  const outfitId = useOutfitStore((s) => s.outfitId);
  const walking = useMemo(() => effects(currentStats({ stats, title }, outfitId), level), [stats, title, outfitId, level]);

  // Using something while walking around keeps you in first person (seen through your eyes).
  const handleInteract = useCallback(
    (id: string) => {
      if (handleMatTask(id)) return;
      const bed = useBedStore.getState();
      if (id === BED_TASK.straighten) bed.straighten();
      else if (id.startsWith(BED_TASK.corner)) bed.tuck(Number(id.slice(BED_TASK.corner.length)));
      else focus(id, "firstPerson");
    },
    [focus],
  );

  return (
    <SceneCanvas camera={{ position: OVERVIEW.camera, fov: OVERVIEW_FOV, near: 0.02, far: 90 }}>
      <color attach="background" args={["#ece7df"]} />
      <fog attach="fog" args={["#ece7df", 26, 48]} />
      {/*
        Each part has its own loading boundary: if something loads later (a texture,
        the avatar), only that part waits — the rest of the room keeps drawing.
      */}
      <RoomLighting />
      <RoomEffects />
      <Suspense fallback={null}>
        <RoomShell />
        <WindowSky />
        <RoomInterior />
      </Suspense>
      {roomLayout.map((item) => (
        <Suspense key={item.id} fallback={null}>
          <PlacedItem item={item} />
        </Suspense>
      ))}
      <Suspense fallback={null}>
        <MusicWall />
      </Suspense>
      <Suspense fallback={null}>
        <RoomCat />
        <ShelfBooks />
        <DeskNotebook />
        <RoomPrayerMat />
        <DeadliftGame />
        <DumbbellGame />
        <PortfolioBeacon />
        {process.env.NODE_ENV !== "production" && <LayoutCheck />}
        <BedCover />
      </Suspense>
      <Suspense fallback={null}>
      {mode === "waking" ? (
        <WakeUpSequence />
      ) : mode === "overview" ? (
        <>
          {entering ? (
            <ScreenZoom screen={entering.screen} />
          ) : focusedId === "chess" ? (
            <ChessSeat />
          ) : eyeStation ? (
            <StationEyeCamera station={eyeStation} />
          ) : (
            <CameraRig animateIn={hasWalked} />
          )}
          <AvatarStandIn />
        </>
      ) : (
        <>
        <StepCounter />
        <FirstPersonController
          key={spawnCount}
          speed={walking.speed}
          extraReach={walking.reach}
          spawn={playerSpawn ?? PLAYER_SPAWN}
          bounds={FLOOR_BOUNDS}
          colliders={colliders}
          interactables={interactables}
          onInteract={handleInteract}
          hands={matHands}
        />
        <PrayerMatCarry key={`mat-${spawnCount}`} />
        </>
      )}
      </Suspense>
      <WardrobeFraming />
      <NotebookFraming />
      <SceneWarmUp />
      <AmbientSound />
    </SceneCanvas>
  );
}
