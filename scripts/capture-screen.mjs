#!/usr/bin/env node
/**
 * Takes the picture of the portfolio page that the 3D room's monitor shows
 * (`npm run screen`, with `npm run dev` running). Run it after changing the page.
 *
 * Base URL: SMOKE_URL (default http://localhost:3000).
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.SMOKE_URL ?? "http://localhost:3000";
const FILE = "public/screens/portfolio.jpg";

mkdirSync("public/screens", { recursive: true });
const browser = await chromium.launch();
// The shape of the monitor's screen, measured along its curve.
const page = await browser.newPage({ viewport: { width: 1280, height: 557 }, deviceScaleFactor: 1.6 });
await page.goto(`${BASE}/portfolio`, { waitUntil: "load", timeout: 120_000 });
await page.addStyleTag({ content: "nextjs-portal { display: none } ::-webkit-scrollbar { display: none }" });
await page.waitForTimeout(1500);
await page.screenshot({ path: FILE, type: "jpeg", quality: 88 });
await browser.close();
console.log(`Saved ${FILE}`);
