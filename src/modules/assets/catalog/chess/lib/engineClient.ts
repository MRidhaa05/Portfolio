import { search, type SearchOptions, type SearchResult } from "./engine";
import type { Position } from "./rules";

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, (result: SearchResult | null) => void>();

/** Asks the engine for a move, in the background. */
export function askEngine(position: Position, options: SearchOptions): Promise<SearchResult | null> {
  return new Promise((resolve) => {
    // Without a worker he still plays, just with a much shorter think.
    const here = () => resolve(search(position, { ...options, time: Math.min(options.time, 60) }));
    try {
      if (!worker) {
        worker = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
        worker.onmessage = ({ data }: MessageEvent<{ id: number; result: SearchResult | null }>) => {
          waiting.get(data.id)?.(data.result);
          waiting.delete(data.id);
        };
      }
      const id = nextId++;
      const patience = setTimeout(() => waiting.delete(id) && here(), options.time + 4000);
      waiting.set(id, (result) => {
        clearTimeout(patience);
        resolve(result);
      });
      worker.postMessage({ id, position, options });
    } catch {
      here();
    }
  });
}
