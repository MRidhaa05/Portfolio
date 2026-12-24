import { armchairAsset } from "./catalog/armchair";
import { bedAsset } from "./catalog/bed";
import { bookshelfAsset } from "./catalog/bookshelf";
import {
  curtainsAsset,
  floorLampAsset,
  gymMatAsset,
  mirrorAsset,
  nightstandAsset,
} from "./catalog/decor";
import { cafeTableAsset } from "./catalog/cafe-table";
import { chessSetAsset } from "./catalog/chess";
import { chessRugAsset } from "./catalog/chess-rug";
import { deskAsset } from "./catalog/desk";
import { doorAsset } from "./catalog/door";
import { gamingPcAsset } from "./catalog/gaming-pc";
import { deadliftPlatformAsset, dumbbellRackAsset, gymFloorAsset, plateTreeAsset, weightBenchAsset } from "./catalog/gym";
import { officeChairAsset } from "./catalog/office-chair";
import { mediaConsoleAsset } from "./catalog/media-console";
import { pictureFrameAsset } from "./catalog/picture-frame";
import { wallSpeakerAsset } from "./catalog/wall-speaker";
import { wallShelvesAsset } from "./catalog/wall-shelves";
import { wallTvAsset } from "./catalog/wall-tv";
import { wardrobeAsset } from "./catalog/wardrobe";
import { prayerMatAsset } from "./catalog/prayer-mat";
import { sideTableAsset } from "./catalog/side-table";
import type { AssetDefinition } from "./model/types";

/**
 * The asset catalogue. To add a new 3D object:
 *   1. create `catalog/<name>/` with its component + an `AssetDefinition`
 *   2. register it here
 *   3. place it in the room via `modules/room/config/layout.ts`
 * Nothing else in the app needs to change (open/closed principle).
 */
export const assetRegistry = {
  chessSet: chessSetAsset,
  sideTable: sideTableAsset,
  bookshelf: bookshelfAsset,
  desk: deskAsset,
  door: doorAsset,
  officeChair: officeChairAsset,
  gamingPc: gamingPcAsset,
  cafeTable: cafeTableAsset,
  armchair: armchairAsset,
  gymFloor: gymFloorAsset,
  dumbbellRack: dumbbellRackAsset,
  weightBench: weightBenchAsset,
  deadliftPlatform: deadliftPlatformAsset,
  plateTree: plateTreeAsset,
  wardrobe: wardrobeAsset,
  pictureFrame: pictureFrameAsset,
  wallTv: wallTvAsset,
  wallSpeaker: wallSpeakerAsset,
  bed: bedAsset,
  mirror: mirrorAsset,
  floorLamp: floorLampAsset,
  nightstand: nightstandAsset,
  curtains: curtainsAsset,
  chessRug: chessRugAsset,
  gymMat: gymMatAsset,
  mediaConsole: mediaConsoleAsset,
  prayerMat: prayerMatAsset,
  wallShelves: wallShelvesAsset,
} satisfies Record<string, AssetDefinition>;

export type AssetId = keyof typeof assetRegistry;

export const assetIds = Object.keys(assetRegistry) as AssetId[];

export function isAssetId(value: string): value is AssetId {
  return Object.hasOwn(assetRegistry, value);
}

export function getAsset(id: AssetId): AssetDefinition {
  return assetRegistry[id];
}
