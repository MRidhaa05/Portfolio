/**
 * Outfits in your wardrobe. Each one dyes the clothes of your VRoid model
 * (`null` keeps a piece's own colour). For different garments (hoodie, jacket…),
 * export extra outfits from VRoid Studio — see README "Your character".
 */
export interface Outfit {
  id: string;
  name: string;
  description: string;
  top: string | null;
  bottom: string | null;
  shoes: string | null;
}

export const OUTFITS: Outfit[] = [
  { id: "original", name: "Black tee · Everyday", description: "My usual: black tee, black trousers, white trainers.", top: null, bottom: null, shoes: null },
  { id: "white", name: "White tee · Clean", description: "Crisp white tee over black trousers.", top: "#f2f0ec", bottom: null, shoes: null },
  { id: "bone", name: "Bone tee · Neutral", description: "Warm off-white tee with stone trousers.", top: "#e4d9c4", bottom: "#9c9384", shoes: null },
  { id: "navy", name: "Navy tee · Smart", description: "Deep navy tee with charcoal trousers.", top: "#3a4d86", bottom: "#4a4c53", shoes: null },
  { id: "forest", name: "Forest tee · Outdoors", description: "Forest green tee with sand trousers.", top: "#4b8a5e", bottom: "#a99d86", shoes: null },
  { id: "burgundy", name: "Burgundy tee · Evening", description: "Rich burgundy tee with black trousers.", top: "#9a3346", bottom: null, shoes: null },
  { id: "grey", name: "Heather grey · Gym", description: "Grey training tee with black joggers.", top: "#8d9096", bottom: "#202125", shoes: "#202125" },
  { id: "sky", name: "Sky tee · Summer", description: "Light sky-blue tee with light-wash trousers.", top: "#9ec9e6", bottom: "#c9c3b6", shoes: null },
];
