import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as engine from "./engine";
import { initialPosition, legalMoves } from "./rules";

/** A worker that breaks down as soon as it is asked something. */
class BrokenWorker {
  onmessage: unknown = null;
  onerror: ((e: { preventDefault: () => void }) => void) | null = null;
  postMessage() {
    setTimeout(() => this.onerror?.({ preventDefault() {} }));
  }
  terminate() {}
}

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("Worker", BrokenWorker);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.doUnmock("./engine");
});

const position = initialPosition();
const isLegal = (m: engine.SearchResult | null) => legalMoves(position).some((l) => l.from === m?.from && l.to === m.to);

it("still answers when the worker breaks down", async () => {
  const { askEngine } = await import("./engineClient");
  expect(isLegal(await askEngine(position, { time: 50, depth: 2 }))).toBe(true);
}, 2000);

it("plays any legal move when the engine itself fails", async () => {
  vi.doMock("./engine", () => ({
    search: () => {
      throw new TypeError("broken");
    },
  }));
  const { askEngine } = await import("./engineClient");
  expect(isLegal(await askEngine(position, { time: 50, depth: 2 }))).toBe(true);
}, 2000);
