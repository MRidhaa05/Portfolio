import { create } from "zustand";
import type { Look, Piece, PieceStyle } from "../config/clothes";
import { CUSTOM_OUTFIT, OUTFITS } from "../config/outfits";
import { outfitById, outfitIdOf } from "../lib/look";

/** What your avatar is wearing. */
interface OutfitState {
  look: Look;
  /** Which outfit `look` is (config/outfits.ts), or "custom". */
  outfitId: string;
  /** Your last own mix, so you can go back to it after wearing an outfit. */
  mix: Look | null;
  /** Put on an outfit by id. */
  wear: (id: string) => void;
  setLook: (look: Look) => void;
  /** Change the design or colours of one piece. */
  restyle: (piece: Piece, change: Partial<PieceStyle>) => void;
}

export const useOutfitStore = create<OutfitState>()((set, get) => ({
  look: OUTFITS[0].look,
  outfitId: OUTFITS[0].id,
  mix: null,
  wear: (id) => get().setLook(outfitById(id, get().mix).look),
  setLook: (look) => {
    const outfitId = outfitIdOf(look);
    set(outfitId === CUSTOM_OUTFIT ? { look, outfitId, mix: look } : { look, outfitId });
  },
  restyle: (piece, change) => {
    const { look, setLook } = get();
    setLook({ ...look, [piece]: { ...look[piece], ...change } } as Look);
  },
}));
