import type { AssetDefinition } from "../../model/types";
import { DeadliftPlatform, PLATFORM } from "./ui/DeadliftPlatform";
import { DumbbellRack, RACK } from "./ui/DumbbellRack";
import { GYM_FLOOR, GymFloor } from "./ui/GymFloor";
import { WeightBench } from "./ui/WeightBench";
import { PLATE_TREE, PlateTree } from "./ui/PlateTree";

export const gymFloorAsset: AssetDefinition = {
  name: "Gym flooring",
  category: "sports",
  description: "Black recycled-rubber tiles marking out the gym corner.",
  size: [GYM_FLOOR.width, 0.01, GYM_FLOOR.depth],
  viewpoint: { camera: [3, 3, 3], target: [0, 0, 0] },
  focusable: false,
  solid: false,
  Component: GymFloor,
};

export const dumbbellRackAsset: AssetDefinition = {
  name: "Dumbbell rack",
  category: "sports",
  description: "Two-tier rack of rubber hex dumbbell pairs, 5 to 30 kg — heavier ones are visibly bigger.",
  size: [RACK.width, RACK.height, RACK.depth],
  viewpoint: { camera: [0.6, 1.2, 1.8], target: [0, 0.55, 0] },
  hint: "Pick a weight and an exercise",
  action: "Pick up dumbbells",
  Component: DumbbellRack,
};

export const weightBenchAsset: AssetDefinition = {
  name: "Weight bench",
  category: "sports",
  description: "Flat bench for presses and rows.",
  size: [0.5, 0.47, 1.2],
  viewpoint: { camera: [1.2, 1, 1.2], target: [0, 0.35, 0] },
  focusable: false,
  Component: WeightBench,
};

export const deadliftPlatformAsset: AssetDefinition = {
  name: "Deadlift platform",
  credit: "barbell",
  category: "sports",
  description: "2.4 m lifting platform with a loaded Olympic barbell.",
  size: [PLATFORM.size, 0.5, PLATFORM.size],
  viewpoint: { camera: [0.95, 1.2, 1.25], target: [0, 0.7, 0.1] }, // within the close-up's 1.6 m, framing the lifter
  action: "Deadlift (mash Space)",
  hint: "Deadlift platform — loaded and ready",
  Component: DeadliftPlatform,
};

export const plateTreeAsset: AssetDefinition = {
  name: "Plate tree",
  category: "sports",
  description: "Steel plate tree with colour-coded bumper plates (25 kg red, 20 blue, 15 yellow, 10 green) and change plates.",
  size: [PLATE_TREE.width, PLATE_TREE.height, PLATE_TREE.depth],
  viewpoint: { camera: [1.3, 1.3, 1.5], target: [0, 0.6, 0] },
  focusable: false,
  Component: PlateTree,
};
