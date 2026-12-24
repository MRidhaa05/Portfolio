import type { Look } from "./clothes";

/**
 * Ready-made outfits in your wardrobe. Edit freely: designs and colours are listed in
 * config/clothes.ts (`color: null` keeps your model's own colour). The ids are used for
 * saved progress and stat bonuses, so keep those.
 */
export interface Outfit {
  id: string;
  name: string;
  description: string;
  look: Look;
}

const WHITE = "#f2f0ec";
const BLACK = "#1c1c1e";
const ownShoes = { design: "plain", color: null, accent: BLACK } as const;
const ownBottom = { design: "plain", color: null, accent: WHITE } as const;

export const OUTFITS: Outfit[] = [
  { id: "original", name: "Black tee · Everyday", description: "My usual: black tee, black trousers, white trainers.", look: { top: { design: "plain", color: null, accent: WHITE }, bottom: ownBottom, shoes: ownShoes } },
  { id: "white", name: "Wave tee · Clean", description: "White tee with a wave print over black trousers.", look: { top: { design: "wave", color: WHITE, accent: "#e08a2e" }, bottom: ownBottom, shoes: { design: "sole", color: "#f1f1f1", accent: "#e08a2e" } } },
  { id: "bone", name: "Bone tee · Neutral", description: "Warm off-white tee with stone trousers.", look: { top: { design: "plain", color: "#e4d9c4", accent: WHITE }, bottom: { design: "plain", color: "#a99d86", accent: WHITE }, shoes: { design: "plain", color: "#c9b28f", accent: WHITE } } },
  { id: "navy", name: "Breton · Smart", description: "Navy-striped tee with charcoal trousers.", look: { top: { design: "stripes", color: WHITE, accent: "#2b3a68" }, bottom: { design: "plain", color: "#4a4c53", accent: WHITE }, shoes: ownShoes } },
  { id: "forest", name: "Colour block · Outdoors", description: "Forest and sand tee with camo trousers.", look: { top: { design: "block", color: "#4b8a5e", accent: "#e4d9c4" }, bottom: { design: "camo", color: "#5d6340", accent: "#a99d86" }, shoes: { design: "sole", color: "#8b5a3c", accent: WHITE } } },
  { id: "burgundy", name: "Raglan · Evening", description: "Bone tee with burgundy sleeves and dark jeans.", look: { top: { design: "raglan", color: "#e4d9c4", accent: "#9a3346" }, bottom: { design: "denim", color: "#33415c", accent: WHITE }, shoes: { design: "sole", color: "#202125", accent: WHITE } } },
  { id: "grey", name: "Training kit · Gym", description: "Grey training tee with side-stripe joggers.", look: { top: { design: "band", color: "#8d9096", accent: BLACK }, bottom: { design: "track", color: "#202125", accent: WHITE }, shoes: { design: "sole", color: "#202125", accent: "#e3b23c" } } },
  { id: "sky", name: "Tie-dye · Summer", description: "Sky-blue tie-dye tee with light-wash jeans.", look: { top: { design: "tiedye", color: "#6db3de", accent: WHITE }, bottom: { design: "denim", color: "#7d9cc0", accent: WHITE }, shoes: ownShoes } },
  { id: "home", name: "Lounge · Barefoot", description: "Soft sand tee and grey joggers, no shoes.", look: { top: { design: "plain", color: "#c9b79a", accent: WHITE }, bottom: { design: "track", color: "#8d9096", accent: WHITE }, shoes: { design: "barefoot", color: null, accent: BLACK } } },
];

/** The id of a mix of your own (not one of the outfits above). */
export const CUSTOM_OUTFIT = "custom";
