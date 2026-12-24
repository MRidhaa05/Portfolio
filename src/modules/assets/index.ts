/**
 * Public API of the `assets` module — a catalogue of self-contained,
 * procedurally built 3D objects. Other modules import only from here.
 */
export { assetRegistry, assetIds, getAsset, isAssetId, type AssetId } from "./registry";
export { Asset } from "./ui/Asset";
export { SIDE_TABLE_HEIGHT } from "./catalog/side-table";
export { createBook, SHELF, type UvRect } from "./catalog/bookshelf";
export { FOLDED, MAT_DESIGNS, matDesign, PRAYER_MAT, PrayerMat, type MatDesignId } from "./catalog/prayer-mat";
export { WALL_SHELVES } from "./catalog/wall-shelves";
export { CAFE_TABLE_HEIGHT } from "./catalog/cafe-table";
export { WALL_SPEAKER } from "./catalog/wall-speaker";
export { MUSIC_TV } from "./catalog/wall-tv";
export { BED, BED_CORNERS, BedBlanket, type BedMaking, type ClothCapsule } from "./catalog/bed";
export type { AssetAction, AssetOptions, AssetCategory, AssetDefinition, AssetProps, HandStep, Viewpoint } from "./model/types";
export { lampSwitch } from "./lib/lampSwitch";
export { DESK, MOUSE } from "./catalog/desk";
export { leafCurve, Notebook, NOTEBOOK, RISE, type NotebookState } from "./catalog/notebook";
export { Barbell, Dumbbell } from "./catalog/gym/ui/parts";
export { CAT_COATS, CatModel, type CatCoat, type CatMotion } from "./catalog/cat";
export { DUMBBELL_WEIGHTS } from "./catalog/gym/ui/DumbbellRack";
export * as chess from "./catalog/chess/public";
export type { Color as ChessColor } from "./catalog/chess/lib/rules";
