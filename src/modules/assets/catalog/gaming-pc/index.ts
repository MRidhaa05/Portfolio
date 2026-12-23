import type { AssetDefinition } from "../../model/types";
import { CASE, PC_SPECS } from "./lib/specs";
import { GamingPc } from "./ui/GamingPc";

export const gamingPcAsset: AssetDefinition = {
  name: "Gaming PC",
  action: "Look inside my PC",
  credit: "gamingPc",
  category: "tech",
  description: `Glass-sided tower: ${PC_SPECS.cpu}, ${PC_SPECS.gpu}, ${PC_SPECS.motherboard}. ${PC_SPECS.storage}.`,
  size: [CASE.width, CASE.height + 0.03, CASE.depth],
  viewpoint: { camera: [0.85, 0.5, 0.3], target: [0, 0.27, -0.03] },
  hint: `${PC_SPECS.cpu} · ${PC_SPECS.gpu} · ${PC_SPECS.motherboard}`,
  Component: GamingPc,
};

export { PC_SPECS };
