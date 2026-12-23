/**
 * Public API of the `avatar` module — your character: your VRoid model
 * (public/models/avatar.vrm) with procedural animation and physics.
 * Used by the room (standing figure) and the player (first-person body).
 */
export { Avatar, type AvatarProps } from "./ui/Avatar";
export { AvatarFigure } from "./ui/AvatarFigure";
export { AVATAR, AVATAR_EYES } from "./config/avatar";
export { strideLength } from "./lib/gait";
export { ACCENTS, DESIGNS, PIECES, SWATCHES, type Look, type Piece, type PieceStyle } from "./config/clothes";
export { CUSTOM_OUTFIT, OUTFITS, type Outfit } from "./config/outfits";
export { lookColours, mainColour, outfitById, readLook, shuffleLook } from "./lib/look";
export { drawThumbnail } from "./lib/designs";
export { useOutfitStore } from "./model/outfit.store";
export type { AvatarHands, AvatarLift, AvatarHandAim, AvatarMotion, AvatarPosture, AvatarReach, AvatarView, HandStep } from "./model/types";
