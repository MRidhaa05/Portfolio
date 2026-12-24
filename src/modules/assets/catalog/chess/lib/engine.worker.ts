import { search, type SearchOptions } from "./engine";
import type { Position } from "./rules";

/** Runs the engine off the main thread, so the room never stutters while he thinks. */
self.onmessage = ({ data }: MessageEvent<{ id: number; position: Position; options: SearchOptions }>) => {
  self.postMessage({ id: data.id, result: search(data.position, data.options) });
};
