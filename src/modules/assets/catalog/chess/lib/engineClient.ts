import { search, type SearchOptions, type SearchResult } from "./engine";
import { legalMoves, type Position } from "./rules";

let worker: Worker | null = null;
let nextId = 0;
/** What to do with each answer, or without one if the worker broke down. */
const waiting = new Map<number, { answer: (result: SearchResult | null) => void; giveUp: () => void }>();

/** Any legal move, for when the engine itself fails: he must never just sit there. */
function anyMove(position: Position): SearchResult | null {
  const [m] = legalMoves(position);
  return m ? { from: m.from, to: m.to, ...(m.promotion ? { promotion: m.promotion } : {}), score: 0, depth: 0, nodes: 0 } : null;
}

/** Asks the engine for a move, in the background. */
export function askEngine(position: Position, options: SearchOptions): Promise<SearchResult | null> {
  return new Promise((resolve) => {
    // Without a worker he still plays, just with a much shorter think.
    const here = () => {
      try {
        resolve(search(position, { ...options, time: Math.min(options.time, 60) }));
      } catch {
        resolve(anyMove(position));
      }
    };
    try {
      if (!worker) {
        worker = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
        worker.onmessage = ({ data }: MessageEvent<{ id: number; result: SearchResult | null }>) => {
          waiting.get(data.id)?.answer(data.result);
          waiting.delete(data.id);
        };
        // It broke down: answer everything it still owed, and start a fresh one next time.
        worker.onerror = (event) => {
          event.preventDefault();
          worker?.terminate();
          worker = null;
          const owed = [...waiting.values()];
          waiting.clear();
          owed.forEach(({ giveUp }) => giveUp());
        };
      }
      const id = nextId++;
      const patience = setTimeout(() => waiting.delete(id) && here(), options.time + 4000);
      waiting.set(id, {
        answer: (result) => {
          clearTimeout(patience);
          resolve(result);
        },
        giveUp: () => {
          clearTimeout(patience);
          here();
        },
      });
      worker.postMessage({ id, position, options });
    } catch {
      here();
    }
  });
}
