#!/usr/bin/env node
/**
 * Smoke test: run after every change (`npm run smoke`, with `npm run dev` running).
 *
 * Opens the room in a headless browser and fails if
 *   - the page throws, or logs an error (missing placeholder images are only warned about),
 *   - the dev layout check finds an object inside another,
 *   - a frame costs more than the budget below (draw calls / triangles — these are the
 *     same on every machine, unlike fps), or the scene leaks objects after a minute.
 * Then checks the asset lab and the portfolio page load cleanly.
 *
 * Needs Playwright once: `npm install` then `npx playwright install chromium`.
 * Base URL: SMOKE_URL (default http://localhost:3000).
 */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = process.env.SMOKE_URL ?? "http://localhost:3000";
// Quality is pinned to the normal starting level (post effects on), so the numbers don't
// depend on when this slow software-GPU browser would step quality down.
const ROOM_URL = `${BASE}/?quality=1`;
// Measured with everything loaded, avatar included (22 Dec: ~815 calls, ~640k triangles,
// 88 programs — earlier budgets were set before the avatar had loaded). The budget is
// that plus ~10–15 % headroom: anything heavier is a regression to look at.
const BUDGET = { calls: 950, triangles: 720_000, programs: 100 };
const problems = [];
const warnings = [];

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
page.on("console", (m) => {
  if (m.type() !== "error") return;
  const text = m.text();
  if (/status of 404/.test(text)) warnings.push(`missing file (404) — placeholder image?`);
  else if (!/GL Driver|WebGL/.test(text)) problems.push(`console error: ${text.slice(0, 200)}`);
});

const t0 = Date.now();
await page.goto(ROOM_URL, { waitUntil: "load", timeout: 120_000 });
await page.waitForFunction(() => window.__layoutCheck && window.__gl, null, { timeout: 180_000 }).catch(() => problems.push("room never finished loading (no layout check after 3 min)"));
// The avatar (a large VRM) arrives after the room: wait for it, or its textures would
// look like a memory leak between the two samples below.
await page
  .waitForFunction(() => { let skinned = false; window.__scene?.traverse((o) => { if (o.isSkinnedMesh && o.name !== "cat") skinned = true; }); return skinned; }, null, { timeout: 180_000 })
  .catch(() => problems.push("avatar never loaded (no skinned mesh after 3 min)"));
await page.waitForTimeout(5000);
const loadSeconds = ((Date.now() - t0) / 1000).toFixed(1);

// Shadows are redrawn every 2nd frame and another pass runs every 3rd, so frames differ a lot
// in cost: average over whole cycles of 6, or a slow browser's few frames give a random result.
const sample = () =>
  page.evaluate(async () => {
    const gl = window.__gl;
    gl.info.autoReset = false;
    gl.info.reset();
    let frames = 0;
    const start = performance.now();
    await new Promise((done) => {
      const tick = () => (++frames, frames % 6 || performance.now() - start < 3000 ? requestAnimationFrame(tick) : done());
      requestAnimationFrame(tick);
    });
    const { render, memory, programs } = gl.info;
    gl.info.autoReset = true;
    return {
      calls: Math.round(render.calls / frames),
      triangles: Math.round(render.triangles / frames),
      geometries: memory.geometries,
      textures: memory.textures,
      programs: programs.length,
      layout: window.__layoutCheck.map((p) => (typeof p === "string" ? p : JSON.stringify(p))),
    };
  });

let first;
if (!problems.some((p) => p.startsWith("room never"))) {
  first = await sample();
  for (const p of first.layout) problems.push(`layout: ${p}`);
  if (first.calls > BUDGET.calls) problems.push(`too many draw calls per frame: ${first.calls} (budget ${BUDGET.calls})`);
  if (first.triangles > BUDGET.triangles) problems.push(`too many triangles per frame: ${first.triangles} (budget ${BUDGET.triangles})`);
  if (first.programs > BUDGET.programs) problems.push(`too many shader programs: ${first.programs} (budget ${BUDGET.programs})`);
  await page.waitForTimeout(60_000);
  const later = await sample();
  if (later.geometries > first.geometries * 1.1 + 20 || later.textures > first.textures * 1.1 + 5)
    problems.push(`GPU memory keeps growing: geometries ${first.geometries}→${later.geometries}, textures ${first.textures}→${later.textures}`);
}

for (const path of ["/lab", "/portfolio", "/credits"]) {
  const before = problems.length;
  await page.goto(`${BASE}${path}`, { waitUntil: "load", timeout: 120_000 });
  await page.waitForTimeout(8000);
  if (problems.length > before) problems.splice(before, problems.length - before, ...problems.slice(before).map((p) => `${path}: ${p}`));
}
await browser.close();

console.log(`\nRoom loaded in ${loadSeconds}s (headless, software GPU)`);
if (first) console.log(`Per frame: ${first.calls} draw calls, ${first.triangles.toLocaleString()} triangles · ${first.programs} shaders · ${first.geometries} geometries · ${first.textures} textures`);
for (const w of new Set(warnings)) console.log(`warning: ${w}`);
if (problems.length) {
  console.log(`\nSMOKE TEST FAILED (${problems.length}):`);
  for (const p of problems) console.log(`  ✗ ${p}`);
  process.exit(1);
}
console.log("\nSMOKE TEST PASSED ✓");
